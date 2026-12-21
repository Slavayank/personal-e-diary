<?php

namespace App\Services\Integrations;

use Generator;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class TmonClient
{
    /** @return list<array<string,mixed>> */
    public function accounts(string $key): array
    {
        $accounts = $this->get($key, 'accounts');
        if (! array_is_list($accounts)) {
            throw new RuntimeException(__('Unexpected Tmon account list.'));
        }
        foreach ($accounts as $account) {
            if (! is_array($account) || ! isset($account['id']) || ! is_string($account['name'] ?? null)
                || ! is_numeric($account['balance'] ?? null) || ! is_string($account['currency'] ?? null)) {
                throw new RuntimeException(__('Incomplete Tmon account.'));
            }
        }

        return $accounts;
    }

    /** @return Generator<int,array<string,mixed>> */
    public function transactions(string $key, string $month): Generator
    {
        $page = 1;
        do {
            $data = $this->get($key, 'transactions', ['month' => $month, 'page' => $page]);
            if (! is_array($data['data'] ?? null) || ! array_is_list($data['data'])
                || ($data['current_page'] ?? null) !== $page
                || ! is_int($data['last_page'] ?? null) || $data['last_page'] < $page) {
                throw new RuntimeException(__('Unexpected Tmon transaction list.'));
            }

            foreach ($data['data'] as $transaction) {
                if (! is_array($transaction) || ! filled($transaction['date'] ?? null)
                    || ! is_string($transaction['date']) || ! is_numeric($transaction['amount'] ?? null)) {
                    throw new RuntimeException(__('Incomplete Tmon transaction.'));
                }
                yield $transaction;
            }

            $page++;
        } while ($page <= $data['last_page']);
    }

    /** @return array<array-key,mixed> */
    private function get(string $key, string $resource, array $query = []): array
    {
        try {
            $response = Http::baseUrl(config('services.tmon.base_url'))
                ->withToken($key)
                ->acceptJson()
                ->withoutRedirecting()
                ->timeout((int) config('services.tmon.timeout', 20))
                ->get($resource, $query);
        } catch (ConnectionException) {
            throw new RuntimeException(__('Tmon is unavailable.'));
        }

        if (! $response->successful()) {
            throw new RuntimeException(match ($response->status()) {
                401, 403 => __('Tmon rejected the API key. Check your Tmon settings.'),
                429 => __('Tmon rate limit reached. Try again later.'),
                default => __('Tmon returned HTTP ').$response->status().'.',
            });
        }

        $data = $response->json();
        if (! is_array($data)) {
            throw new RuntimeException(__('Unexpected Tmon response.'));
        }

        return $data;
    }
}
