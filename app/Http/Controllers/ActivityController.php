<?php

namespace App\Http\Controllers;

use App\Models\WidgetToken;
use App\Services\ActivityHistory;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class ActivityController extends Controller
{
    public function index(Request $request, ActivityHistory $history): JsonResponse
    {
        $input = $request->validate([
            'end' => 'sometimes|date_format:Y-m-d',
            'length' => 'sometimes|integer|in:7,30',
        ]);
        $today = CarbonImmutable::today(config('diary.timezone'));
        $end = min($input['end'] ?? $today->toDateString(), $today->toDateString());
        $start = CarbonImmutable::parse($end, $today->timezone)->subDays(($input['length'] ?? 7) - 1)->toDateString();
        $entries = $history->query($request->user()->id);
        $rows = (clone $entries)->whereBetween('date', [$start, $end])->orderBy('date')->get();

        return response()->json([
            'earliest' => (clone $entries)->min('date'),
            'syncedAt' => ($last = $entries->max('synced_at')) ? CarbonImmutable::parse($last, 'UTC')->toIso8601String() : null,
            'days' => $rows->map(fn (object $row): array => $history->day($row, 12))->values(),
        ])->header('Cache-Control', 'private, no-store');
    }

    public function upload(Request $request, ActivityHistory $history): Response
    {
        $secret = $request->bearerToken();
        abort_unless(is_string($secret) && strlen($secret) === 64, 401);
        $token = WidgetToken::where('token_hash', hash('sha256', $secret))->whereNull('revoked_at')->first();
        abort_unless($token?->activity_write, 401);
        $max = ActivityHistory::MAX_DAY_MS;
        $today = CarbonImmutable::today(config('diary.timezone'))->toDateString();
        $days = $request->validate([
            'days' => 'required|array|list|max:31',
            'days.*' => 'required|array:date,apps,sites',
            'days.*.date' => 'required|date_format:Y-m-d|after_or_equal:2000-01-01|before_or_equal:'.$today.'|distinct',
            'days.*.apps' => 'present|array|max:500',
            'days.*.sites' => 'present|array|max:500',
        ])['days'];

        foreach ($days as $index => $day) {
            foreach (['apps' => "/\\A[\\pL\\pN _().+@&,'-]{1,120}\\.exe\\z/iu", 'sites' => '/\A(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\z/D'] as $key => $pattern) {
                foreach ($day[$key] as $name => $ms) {
                    if (! is_string($name) || strlen($name) > 253 || ! preg_match($pattern, $name) || ! is_int($ms) || $ms < 0 || $ms > $max) {
                        throw ValidationException::withMessages(["days.$index.$key" => __('Invalid activity summary.')]);
                    }
                }
            }
            $total = array_sum($day['apps']);
            if ($total > $max || array_sum($day['sites']) > $total) {
                throw ValidationException::withMessages(["days.$index" => __('Activity duration exceeds the available time.')]);
            }
        }

        $history->store($token->user_id, $days);

        return response()->noContent()->header('Cache-Control', 'private, no-store');
    }
}
