# Requires PowerShell 7 on Windows. Run interactively on your own PC only.
# Total active time only. No titles, domains, keystrokes, screen content or process names.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][uri]$Site,
    [ValidateRange(1,120)][int]$IdleMinutes=5,
    [string]$TimeZone='UTC',
    [switch]$Once
)
$ErrorActionPreference='Stop'
if(!$IsWindows -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 on Windows required'}
if(!$Site.IsAbsoluteUri -or ($Site.Scheme -ne 'https' -and !($Site.Scheme -eq 'http' -and $Site.IsLoopback)) -or $Site.UserInfo -or $Site.PathAndQuery -ne '/' -or $Site.Fragment){throw 'Use an HTTPS origin or HTTP localhost'}
$zone=[TimeZoneInfo]::FindSystemTimeZoneById($TimeZone)
$endpoint=[uri]::new($Site,'/api/v1/activity')
Write-Host "Daily active time only -> $endpoint. Stop with Ctrl+C."
$token=Read-Host 'Device key' -AsSecureString
if($token.Length -ne 64){throw 'Invalid device key'}
if(!('DiaryIdle' -as [type])){
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class DiaryIdle {
 [StructLayout(LayoutKind.Sequential)]
 struct LASTINPUTINFO { public uint cbSize,dwTime; }
 [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO info);
 public static uint Milliseconds(){
    var info=new LASTINPUTINFO{cbSize=8};
    if(!GetLastInputInfo(ref info)) return uint.MaxValue;
    return unchecked((uint)Environment.TickCount-info.dwTime);
 }
}
"@
}
$folder=Join-Path $env:LOCALAPPDATA 'PersonalDiary'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$hash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($Site.AbsoluteUri)))
$file=Join-Path $folder ($hash+'.json')
$totals=@{}
if(Test-Path -LiteralPath $file){$totals=Get-Content -Raw -LiteralPath $file | ConvertFrom-Json -AsHashtable}
$i=0
do {
    Start-Sleep -Seconds 5
    $date=[TimeZoneInfo]::ConvertTimeFromUtc([DateTime]::UtcNow,$zone).ToString('yyyy-MM-dd')
    if([DiaryIdle]::Milliseconds() -lt $IdleMinutes*60000){
        $totals[$date]=[Math]::Min(86400000,[int]$totals[$date]+5000)
    }
    $i++
    if($Once -or $i%12 -eq 0){
        $days=@(foreach($day in ($totals.Keys | Sort-Object -Descending | Select-Object -First 7)){
            @{date=$day;apps=@{'active-time.exe'=$totals[$day]};sites=@{}}
        })
        if(!$days.Count){continue}
        $totals=@{}
        foreach($item in $days){$totals[$item.date]=$item.apps['active-time.exe']}
        $totals | ConvertTo-Json | Set-Content -LiteralPath $file -Encoding utf8
        $options=@{Uri=$endpoint;Method='Post';Authentication='Bearer';Token=$token;MaximumRedirection=0;ContentType='application/json';TimeoutSec=15;Body=(@{days=$days}|ConvertTo-Json -Depth 6 -Compress)}
        if($Site.IsLoopback -and $Site.Scheme -eq 'http'){$options.AllowUnencryptedAuthentication=$true}
        try{Invoke-RestMethod @options | Out-Null;Write-Host 'Synced'}
        catch{Write-Warning 'Sync failed. Check the address, date and device key.';if($Once){exit 1}}
    }
}while(!$Once)
