<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use DateTimeImmutable;
use DateTimeZone;
use Exception;
use Illuminate\Support\Arr;

class SleepIndex
{
    /** Sleep is a wake-date observation. All clocks must carry an offset; source flags are explicit. */
    public function calculate(array $night, array $previous): array
    {
        $night = $this->normalize($night);
        $previous = array_map(fn ($candidate) => is_array($candidate) ? $this->normalize($candidate) : $candidate, $previous);
        $duration = $night['durationMinutes'] ?? null;
        $durationScore = is_int($duration) && $duration > 0 ? 100 * min($duration / 420, 1) : null;
        $reasons = $this->reasons($night);
        $current = $this->clocks($night);
        $history = [];
        foreach ($previous as $candidate) {
            if (! is_array($candidate) || $this->reasons($candidate) !== []) {
                continue;
            }
            $clocks = $this->clocks($candidate);
            if ($current !== null && $clocks['date'] < $current['date']) {
                $history[$clocks['date']] ??= $clocks;
            }
        }
        krsort($history);
        $history = array_slice($history, 0, 7);
        $regularity = null;
        if (count($history) < 3) {
            $reasons[] = 'insufficient_history';
        } elseif ($current !== null) {
            $delta = max($this->distance($current['onset'], $this->median(array_column($history, 'onset'))),
                $this->distance($current['wake'], $this->median(array_column($history, 'wake'))));
            $regularity = 100 * max(0, min(1, (180 - $delta) / 120));
        }
        $fields = ['durationMinutes', 'onsetAt', 'wakeAt', 'complete', 'provisional', 'isPrimaryNight', 'boundariesCovered', 'missingMinutes',
            'observedNonSleepMinutes', 'lightMinutes', 'deepMinutes', 'remMinutes', 'remSupported', 'sourceScore'];
        $index = $durationScore !== null && $regularity !== null ? (int) round(.6 * $durationScore + .4 * $regularity) : null;

        return array_replace(array_fill_keys($fields, null), Arr::only($night, $fields), [
            'durationRecommendedMet' => $durationScore === null ? null : $duration >= 420,
            'goalProgressPercent' => $durationScore === null ? null : (int) round(min(1, $duration / 480) * 100),
            'durationComponent' => $durationScore === null ? null : (int) round($durationScore),
            'regularityComponent' => $regularity === null ? null : (int) round($regularity),
            'index' => $index,
            // A not-yet-final session (truncated end, provisional flag) still has enough data for a
            // preliminary score: show it marked as provisional instead of hiding the whole index.
            'indexProvisional' => $index !== null && $reasons !== [],
            'historyNights' => count($history), 'reasons' => $reasons, 'goalMinutes' => 480, 'indexLabel' => __('Sleep index: duration and regularity'),
        ]);
    }

    /**
     * A closed session has observed boundaries and no missing minutes. The exporter may still mark
     * it provisional for two hours after the last sleep minute; the index can be computed at once.
     *
     * @param  array<string,mixed>  $night
     * @return array<string,mixed>
     */
    public function normalize(array $night): array
    {
        if (($night['boundariesCovered'] ?? false) !== true || ($night['missingMinutes'] ?? 0) !== 0
            || ($night['provisional'] ?? false) !== true) {
            return $night;
        }
        $wake = $night['wakeAt'] ?? null;
        if (! is_string($wake)) {
            return $night;
        }
        try {
            if (CarbonImmutable::parse($wake)->addMinutes(5)->isPast()) {
                $night['provisional'] = false;
                $night['complete'] = true;
            }
        } catch (\Throwable) {
        }

        return $night;
    }

    private function reasons(array $night): array
    {
        $reasons = [];
        $night += ['isPrimaryNight' => true];
        foreach (['complete' => true, 'provisional' => false, 'isPrimaryNight' => true, 'boundariesCovered' => true, 'missingMinutes' => 0] as $field => $required) {
            if (($night[$field] ?? null) !== $required) {
                $reasons[] = $field;
            }
        }
        if (! is_int($night['durationMinutes'] ?? null) || $night['durationMinutes'] <= 0) {
            $reasons[] = 'duration_unavailable';
        }
        if ($this->clocks($night) === null) {
            $reasons[] = 'timestamps_unavailable';
        }

        return $reasons;
    }

    /** @return array{date:string,onset:int,wake:int}|null */
    private function clocks(array $night): ?array
    {
        $tz = new DateTimeZone(config('diary.timezone'));
        foreach (['onsetAt', 'wakeAt'] as $field) {
            $raw = $night[$field] ?? null;
            if (! is_string($raw) || ! preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/D', $raw)) {
                return null;
            }
            try {
                $time = (new DateTimeImmutable($raw))->setTimezone($tz);
            } catch (Exception) {
                return null;
            }
            $times[$field] = $time;
        }
        if ($times['wakeAt'] <= $times['onsetAt']) {
            return null;
        }
        $minute = static fn (DateTimeImmutable $time): int => (int) $time->format('G') * 60 + (int) $time->format('i');

        return ['date' => $times['wakeAt']->format('Y-m-d'), 'onset' => $minute($times['onsetAt']), 'wake' => $minute($times['wakeAt'])];
    }

    private function distance(float $a, float $b): float
    {
        $gap = abs($a - $b);

        return min($gap, 1440 - $gap);
    }

    /** Evaluate each unwrapping of the 24-hour circle and retain its least-deviation median. */
    private function median(array $minutes): float
    {
        sort($minutes);
        $bestScore = INF;
        $best = 0;
        $n = count($minutes);
        for ($i = 0; $i < $n; $i++) {
            $center = fmod(($minutes[intdiv($n - 1, 2)] + $minutes[intdiv($n, 2)]) / 2, 1440);
            $score = array_sum(array_map(fn (int $value): float => $this->distance($value % 1440, $center), $minutes));
            if ($score < $bestScore) {
                $best = $center;
                $bestScore = $score;
            }
            $minutes[] = array_shift($minutes) + 1440;
        }

        return $best;
    }
}
