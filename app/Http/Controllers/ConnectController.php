<?php

namespace App\Http\Controllers;

use App\Services\Integrations\TmonClient;
use App\Services\Integrations\TodoistClient;
use Carbon\CarbonImmutable as Day;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class ConnectController
{
    public function ask(Request $r)
    {
        $text = $r->validate(['message' => 'required|string|max:3000'])['message'];
        $key = config('services.mistral.token');
        abort_unless($key, 422, __('Mistral key missing.'));
        try {
            $answer = Http::withoutRedirecting()->withToken($key)->timeout(30)->post('https://api.mistral.ai/v1/chat/completions',
                ['model' => 'mistral-small-latest', 'max_tokens' => 700, 'messages' => [['role' => 'user', 'content' => $text]]])->json('choices.0.message.content');
        } catch (\Throwable) {
            $answer = null;
        }
        abort_unless(is_string($answer), 422, __('Could not get a response from Mistral.'));

        return ['answer' => $answer];
    }

    public function sync(Request $r)
    {
        $input = $r->validate(['source' => 'required|in:todoist,tmon', 'month' => 'required|date_format:Y-m']);
        $source = $input['source'];
        $month = $input['month'];
        $key = config("services.$source.token");
        abort_unless($key, 422, __('Connection key missing.'));
        $owner = $r->user();
        $zone = config('diary.timezone');
        $rows = [];
        try {
            if ($source === 'todoist') {
                foreach ((new TodoistClient($key))->tasks() as $task) {
                    $date = substr($task['due']['date'] ?? '', 0, 10);
                    if (! $date) {
                        continue;
                    }
                    if (! isset($task['id'],$task['content']) || ! Day::canBeCreatedFromFormat($date, 'Y-m-d')) {
                        throw new RuntimeException;
                    }
                    $rows[] = ['kind' => 'task', 'date' => $date, 'ref' => (string) $task['id'], 'data' => ['title' => $task['content'], 'done' => false]];
                }
            } else {
                $client = new TmonClient;
                $currencies = array_column($client->accounts($key), 'currency', 'id');
                foreach ($client->transactions($key, $month) as $item) {
                    if (isset($item['transfer_id']) || ($item['type'] ?? null) === 'transfer' || (float) $item['amount'] === 0.0) {
                        continue;
                    }
                    $incoming = $item['amount'] > 0;
                    $id = $item[$incoming ? 'to_account_id' : 'from_account_id'] ?? '';
                    $currency = $item[$incoming ? 'to_account' : 'account']['currency'] ?? $currencies[$id] ?? $item['currency'] ?? null;
                    if ($currency !== ($owner->preferences['currency'] ?? 'RUB')) {
                        throw new RuntimeException;
                    }
                    $date = strlen($item['date']) === 10 ? $item['date'] : Day::parse($item['date'], 'UTC')->setTimezone($zone)->toDateString();
                    if (! str_starts_with($date, $month.'-')) {
                        continue;
                    }
                    $rows[] = ['kind' => 'money', 'date' => $date, 'data' => ['label' => $item['category']['name'] ?? 'Tmon', 'amount' => (int) round(abs($item['amount']) * 100), 'type' => $incoming ? 'income' : 'expense']];
                }
            }
        } catch (\Throwable) {
            abort(422, __('Import canceled. Check your key, API access, data format and account currency.'));
        }
        DB::transaction(function () use ($source, $month, $owner, $rows) {
            $keys = ['user_id' => $owner->id, 'source' => $source];
            $old = DB::table('records')->where($keys);
            if ($source === 'tmon') {
                $old->where('date', 'like', $month.'-%');
            }
            $old->delete();
            foreach ($rows as $row) {
                $row['data'] = json_encode($row['data'], JSON_THROW_ON_ERROR);
                DB::table('records')->insert($row + $keys + ['created_at' => now(), 'updated_at' => now()]);
            }
            DB::table('sync_times')->updateOrInsert($keys, ['at' => now()->toIso8601String()]);
        });

        return ['count' => count($rows)];
    }
}
