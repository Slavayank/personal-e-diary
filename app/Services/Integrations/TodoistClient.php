<?php

namespace App\Services\Integrations;

use Carbon\CarbonInterface;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class TodoistClient
{
    private string $baseUrl;

    private int $timeout;

    public function __construct(private string $token, ?string $baseUrl = null, ?int $timeout = null)
    {
        $this->baseUrl = rtrim($baseUrl ?? (string) config('services.todoist.base_url'), '/');
        $this->timeout = $timeout ?? (int) config('services.todoist.timeout', 20);
    }

    /** @return list<array<string,mixed>> */
    public function projects(): array
    {
        return $this->paginate('/projects');
    }

    /** @return list<array<string,mixed>> */
    public function tasks(): array
    {
        return $this->paginate('/tasks');
    }

    /** @return list<array<string,mixed>> */
    public function sections(): array
    {
        return $this->paginate('/sections');
    }

    /**
     * @return list<array<string,mixed>>
     */
    public function completed(CarbonInterface $since, CarbonInterface $until): array
    {
        return $this->paginate('/tasks/completed/by_completion_date', [
            'since' => $since->copy()->utc()->toIso8601String(),
            'until' => $until->copy()->utc()->toIso8601String(),
        ], 'items');
    }

    /** @return array<string,mixed> */
    public function create(array $attributes, ?string $operationId = null): array
    {
        return $this->json('post', '/tasks', $attributes, $operationId);
    }

    /** @return array<string,mixed> */
    public function update(string $taskId, array $attributes, ?string $operationId = null): array
    {
        return $this->json('post', '/tasks/'.rawurlencode($taskId), $attributes, $operationId);
    }

    public function task(string $taskId): array
    {
        return $this->get('/tasks/'.rawurlencode($taskId));
    }

    public function close(string $taskId): void
    {
        try {
            $response = Http::withoutRedirecting()->withToken($this->token)
                ->acceptJson()
                ->timeout($this->timeout)
                ->send('POST', $this->baseUrl.'/tasks/'.rawurlencode($taskId).'/close');
        } catch (ConnectionException) {
            throw new RuntimeException(__('No response from Todoist. Check the task status in Todoist.'));
        }

        if ($response->failed()) {
            throw new RuntimeException(__('Todoist could not close the task (HTTP ').$response->status().').');
        }
    }

    /**
     * @return list<array<string,mixed>>
     */
    private function paginate(string $path, array $query = [], string $itemsKey = 'results'): array
    {
        $items = [];
        $cursor = null;
        $pages = 0;
        do {
            $pageQuery = ['limit' => 200] + $query;
            if ($cursor !== null) {
                $pageQuery['cursor'] = $cursor;
            }
            $page = $this->get($path, $pageQuery);
            $batch = $page[$itemsKey] ?? null;
            if (! is_array($batch)) {
                throw new RuntimeException(__('Unexpected Todoist task list.'));
            }
            array_push($items, ...$batch);
            $cursor = $page['next_cursor'] ?? null;
            $pages++;
        } while (is_string($cursor) && $cursor !== '' && $pages < 50);

        if (is_string($cursor) && $cursor !== '') {
            throw new RuntimeException(__('Incomplete Todoist task list.'));
        }

        return $items;
    }

    /** @return array<string,mixed> */
    private function get(string $path, array $query = []): array
    {
        try {
            $response = Http::withoutRedirecting()->withToken($this->token)
                ->acceptJson()
                ->timeout($this->timeout)
                ->get($this->baseUrl.$path, $query);
        } catch (ConnectionException) {
            throw new RuntimeException(__('Todoist is unavailable. Check your network and token.'));
        }

        if ($response->failed()) {
            throw new RuntimeException(__('Todoist returned HTTP ').$response->status().'.');
        }

        $data = $response->json();

        return is_array($data) ? $data : [];
    }

    /** @return array<string,mixed> */
    private function json(string $method, string $path, array $attributes, ?string $operationId): array
    {
        try {
            $response = Http::withoutRedirecting()->withToken($this->token)
                ->withHeaders($operationId === null ? [] : ['X-Request-Id' => $operationId])
                ->acceptJson()
                ->timeout($this->timeout)
                ->{$method}($this->baseUrl.$path, $attributes);
        } catch (ConnectionException) {
            throw new RuntimeException(__('Todoist is unavailable. Check your network and token.'));
        }

        if ($response->failed()) {
            throw new RuntimeException(__('Todoist returned HTTP ').$response->status().'.', $response->status());
        }

        $data = $response->json();

        return is_array($data) ? $data : [];
    }
}
