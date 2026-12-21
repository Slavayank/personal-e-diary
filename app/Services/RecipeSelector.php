<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

class RecipeSelector
{
    /** @var array<string, list<array<string,mixed>>>|null */
    private ?array $pool;

    /** @param array<string, list<array<string,mixed>>>|null $pool */
    public function __construct(?array $pool = null)
    {
        $this->pool = $pool;
    }

    /**
     * Four stable options per meal for a date. The first option is the daily suggestion.
     *
     * @return array{breakfast:list<array<string,mixed>>,lunch:list<array<string,mixed>>,dinner:list<array<string,mixed>>}
     */
    public function forDate(string $date): array
    {
        return [
            'breakfast' => $this->options('breakfast', $date),
            'lunch' => $this->options('lunch', $date),
            'dinner' => $this->options('dinner', $date),
        ];
    }

    /**
     * The pool rotates once per day, so the same meal cannot repeat until the whole pool is used.
     * Four options are the next four days of the rotation.
     *
     * @return list<array<string,mixed>>
     */
    public function options(string $meal, string $date, int $count = 4): array
    {
        $pool = $this->pool($meal);
        $size = count($pool);
        $start = $this->index($meal, $date, $size);
        $options = [];
        for ($offset = 0; $offset < $size && count($options) < $count; $offset++) {
            $options[] = $pool[($start + $offset) % $size];
        }

        return $options;
    }

    /** @return list<array<string,mixed>> */
    private function pool(string $meal): array
    {
        $pool = $this->pool ?? config(app()->getLocale() === 'ru' ? 'recipes_ru' : 'recipes');
        if (! is_array($pool) || ! isset($pool[$meal]) || ! is_array($pool[$meal]) || $pool[$meal] === []) {
            throw new InvalidArgumentException("Unknown recipe meal: {$meal}");
        }

        return array_values($pool[$meal]);
    }

    private function index(string $meal, string $date, int $size): int
    {
        $day = (int) floor(CarbonImmutable::parse($date, 'UTC')->startOfDay()->getTimestamp() / 86400);
        $offset = abs(crc32($meal)) % $size;

        return ((($day + $offset) % $size) + $size) % $size;
    }
}
