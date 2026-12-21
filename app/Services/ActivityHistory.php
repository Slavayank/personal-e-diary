<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ActivityHistory
{
    public const MAX_DAY_MS = 86_400_000;

    private const SYSTEM = [
        'diary-windows-shell.exe', 'shellexperiencehost.exe', 'startmenuexperiencehost.exe',
        'sihost.exe', 'searchhost.exe', 'searchapp.exe', 'searchui.exe', 'textinputhost.exe',
        'lockapp.exe', 'logonui.exe', 'taskhostw.exe', 'runtimebroker.exe', 'applicationframehost.exe',
        'systemsettings.exe', 'windowsinternal.composableshell.experiences.textinput.inputapp.exe',
        'shelldialoghost.exe', 'shellhost.exe', 'widgetservice.exe', 'widgets.exe', 'dwm.exe', 'ctfmon.exe',
    ];

    public function query(int $owner): Builder
    {
        return DB::table('activity_days')->where('user_id', $owner);
    }

    public function store(int $owner, array $snapshots): void
    {
        DB::transaction(function () use ($owner, $snapshots): void {
            foreach ($snapshots as $snapshot) {
                $apps = [];
                foreach ($snapshot['apps'] as $name => $ms) {
                    if ($ms === 0) {
                        continue;
                    }
                    $name = strtolower($name);
                    $apps[$name] = ($apps[$name] ?? 0) + $ms;
                }

                DB::statement(
                    'INSERT INTO activity_days (user_id, date, total_ms, apps, sites, synced_at)
                     VALUES (?, ?, ?, ?, ?, ?)
                     ON CONFLICT (user_id, date) DO UPDATE SET total_ms = excluded.total_ms,
                     apps = excluded.apps, sites = excluded.sites, synced_at = excluded.synced_at
                     WHERE excluded.total_ms >= activity_days.total_ms
                     AND (excluded.apps <> activity_days.apps OR excluded.sites <> activity_days.sites)',
                    [$owner, $snapshot['date'], array_sum($apps), json_encode($this->rank($apps), JSON_THROW_ON_ERROR),
                        json_encode($this->rank($snapshot['sites']), JSON_THROW_ON_ERROR), now('UTC')->toDateTimeString()],
                );
            }
        }, 3);
    }

    public function day(object $row, ?int $limit = null): array
    {
        $processes = json_decode($row->apps, true, flags: JSON_THROW_ON_ERROR);
        $sites = json_decode($row->sites, true, flags: JSON_THROW_ON_ERROR);
        $apps = [];
        $systemMs = 0;
        foreach ($processes as ['name' => $name, 'ms' => $ms]) {
            $process = strtolower($name);
            if (in_array($process, self::SYSTEM, true)) {
                $systemMs += $ms;

                continue;
            }
            $label = $this->appLabel($process);
            $apps[$label] = ($apps[$label] ?? 0) + $ms;
        }

        return [
            'date' => $row->date,
            'totalMs' => (int) $row->total_ms,
            'systemMs' => $systemMs,
            'apps' => array_slice($this->rank($apps), 0, $limit),
            'sites' => array_slice($sites, 0, $limit),
        ];
    }

    private function appLabel(string $app): string
    {
        return match ($app) {
            'Browser', 'Браузер', 'chrome.exe', 'chromium.exe', 'browser.exe', 'yandex.exe', 'yandexbrowser.exe',
            'ego.exe', 'ego-browser.exe', 'egobrowser.exe', 'msedge.exe', 'firefox.exe',
            'brave.exe', 'opera.exe', 'vivaldi.exe' => __('Browser'),
            'explorer.exe' => __('File Explorer'),
            'chatgpt.exe' => 'ChatGPT',
            'code.exe' => 'Visual Studio Code',
            'code - insiders.exe' => 'Visual Studio Code Insiders',
            'windowsterminal.exe', 'wt.exe' => __('Windows Terminal'),
            'powershell.exe', 'pwsh.exe' => 'PowerShell',
            'cmd.exe' => __('Command Prompt'),
            'notepad.exe' => __('Notepad'),
            'calc.exe', 'calculatorapp.exe' => __('Calculator'),
            'mspaint.exe', 'paintapp.exe' => 'Paint',
            'snippingtool.exe' => __('Snipping Tool'),
            'taskmgr.exe' => __('Task Manager'),
            'winword.exe' => 'Microsoft Word',
            'excel.exe' => 'Microsoft Excel',
            'powerpnt.exe' => 'Microsoft PowerPoint',
            'outlook.exe', 'olk.exe' => 'Microsoft Outlook',
            'telegram.exe' => 'Telegram',
            'discord.exe' => 'Discord',
            'obsidian.exe' => 'Obsidian',
            'slack.exe' => 'Slack',
            'spotify.exe' => 'Spotify',
            'active-time.exe' => __('Active time'),
            'other.exe' => __('Other app'),
            default => Str::ucfirst(Str::chopEnd($app, '.exe')),
        };
    }

    private function rank(array $rows): array
    {
        ksort($rows);
        arsort($rows, SORT_NUMERIC);
        $ranked = [];
        foreach ($rows as $name => $ms) {
            if ($ms > 0) {
                $ranked[] = ['name' => $name, 'ms' => $ms];
            }
        }

        return $ranked;
    }
}
