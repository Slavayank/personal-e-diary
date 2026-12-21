<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\WidgetToken;
use App\Services\RecipeSelector;
use App\Services\SleepIndex;
use Carbon\CarbonImmutable as Day;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class JournalController
{
    private function records(Request $r)
    {
        return DB::table('records')->where('user_id', $r->user()->id);
    }

    private function prefs(User $u): array
    {
        return ['name' => $u->name] + ($u->preferences ?? []) + [
            'locale' => app()->getLocale(), 'title' => __(config('app.name')), 'currency' => 'RUB', 'goal' => 10000,
            'game' => false, 'english' => false, 'taskPoints' => 1, 'entryPoints' => 1, 'stepPoints' => 1,
        ];
    }

    public function settings(Request $r)
    {
        $data = $r->validate([
            'locale' => 'sometimes|in:en,ru', 'name' => 'required|string|max:120', 'title' => 'required|string|max:60',
            'currency' => 'required|in:RUB,USD,EUR,KZT,GBP,UAH,BYN', 'goal' => 'required|integer|min:1|max:200000',
            'game' => 'required|boolean', 'english' => 'required|boolean',
            'taskPoints' => 'required|integer|min:0|max:100', 'entryPoints' => 'required|integer|min:0|max:100', 'stepPoints' => 'required|integer|min:0|max:100',
        ]);
        $u = $r->user();
        abort_if($this->prefs($u)['currency'] !== $data['currency'] && $this->records($r)->whereIn('kind', ['money', 'debt'])->exists(), 422, __('You can only change currency before recording transactions or debts.'));
        $u->name = $data['name'];
        unset($data['name']);
        foreach (['goal', 'taskPoints', 'entryPoints', 'stepPoints'] as $key) {
            $data[$key] = (int) $data[$key];
        }
        $data['locale'] ??= app()->getLocale();
        if ($data['locale'] !== app()->getLocale() && $data['title'] === __('My Diary')) {
            $data['title'] = __('My Diary', [], $data['locale']);
        }
        $u->preferences = $data;
        $u->save();

        return ['ok' => true];
    }

    private function night($row)
    {
        $data = $row->data;
        if (empty($data['bed']) || empty($data['wake'])) {
            return null;
        }
        $day = Day::parse($row->date, config('diary.timezone'));
        $wake = $day->setTimeFromTimeString($data['wake']);
        $bed = $day->setTimeFromTimeString($data['bed']);
        if ($bed > $wake) {
            $bed = $bed->subDay();
        }

        return ['durationMinutes' => (int) $bed->diffInMinutes($wake), 'onsetAt' => $bed->toIso8601String(), 'wakeAt' => $wake->toIso8601String(), 'complete' => true, 'provisional' => false, 'missingMinutes' => 0, 'boundariesCovered' => true];
    }

    public function state(Request $r, RecipeSelector $recipes, SleepIndex $sleep)
    {
        $zone = config('diary.timezone');
        $today = Day::today($zone);
        $date = $r->validate(['date' => 'sometimes|date_format:Y-m-d'])['date'] ?? $today->toDateString();
        $day = Day::parse($date, $zone);
        $u = $r->user();
        $prefs = $this->prefs($u);
        $rows = $this->records($r)->where(fn ($query) => $query->whereIn('kind', ['post', 'debt', 'video', 'word', 'reward'])->orWhereBetween('date', [$day->startOfMonth()->subDays(14)->toDateString(), $day->endOfMonth()->addDays(7)->toDateString()]))->orderBy('date')->orderBy('id')->get();
        $points = [];
        $world = array_fill_keys(['wizard', 'house', 'workshop', 'lake', 'cat'], 50);
        $summary = ['task' => 0, 'entry' => 0, 'health' => 0];
        $nights = [];
        foreach ($rows as $row) {
            $row->data = json_decode($row->data, true);
            $data = $row->data;
            if ($row->kind === 'health' && ($night = $this->night($row))) {
                $row->sleep = $sleep->calculate($night, $nights);
                $nights[] = $night;
            }
            if ($prefs['game'] && $row->date <= $today->toDateString()) {
                $value = match ($row->kind) {
                    'entry' => filled($data['morning'] ?? null) || filled($data['evening'] ?? null) ? $prefs['entryPoints'] : 0,
                    'task' => ($data['done'] ?? false) ? $prefs['taskPoints'] : 0,
                    'health' => ($data['steps'] ?? 0) >= $prefs['goal'] ? $prefs['stepPoints'] : 0,
                    default => 0
                };
                if ($row->date === $date && isset($summary[$row->kind])) {
                    $summary[$row->kind] += $value;
                }
                if ($row->date <= $date && $row->date >= $day->subDays(6)->toDateString()) {
                    $track = match ($row->kind) {
                        'task' => ($data['done'] ?? false) ? 'workshop' : null,
                        'song','word' => 'workshop',
                        'money' => 'house',
                        'health','exercise' => 'wizard',
                        'entry' => filled($data['morning'] ?? null) || filled($data['evening'] ?? null) ? 'lake' : null,
                        'post' => ($data['status'] ?? '') === 'done' ? 'cat' : null,
                        default => null
                    };
                    if ($track) {
                        $world[$track] = min(100, $world[$track] + 5);
                    }
                }
                $points[$row->date] = ($points[$row->date] ?? 0) + $value;
            }
        }

        return response()->json(['world' => $prefs['game'] ? $world : null, 'summary' => $summary, 'owner' => $u->id, 'today' => $today->toDateString(), 'date' => $date, 'prefs' => $prefs, 'rows' => $rows, 'points' => $points, 'timer' => $u->timer,
            'recipes' => $recipes->forDate($date), 'device' => WidgetToken::where('user_id', $u->id)->where('activity_write', true)->whereNull('revoked_at')->exists(),
            'widget' => WidgetToken::where('user_id', $u->id)->where('activity_write', false)->whereNull('revoked_at')->exists(),
            'sources' => array_values(array_filter(['todoist', 'tmon', 'mistral'], fn ($s) => filled(config("services.$s.token")))),
            'sync' => DB::table('sync_times')->where('user_id', $u->id)->pluck('at', 'source'),
        ])->header('Cache-Control', 'private,no-store');
    }

    public function save(Request $r)
    {
        $base = $r->validate(['kind' => 'required|in:entry,health,task,money,song,stage,debt,post,video,exercise,word,reward,meal', 'date' => 'required|date_format:Y-m-d', 'id' => 'nullable|integer']);
        $kind = $base['kind'];
        $date = $base['date'];
        $rules = match ($kind) {
            'meal' => ['period' => 'required|in:Breakfast,Lunch,Dinner,Snack,Завтрак,Обед,Ужин,Перекус', 'title' => 'required|string|max:200'],
            'stage' => ['stage' => 'required|in:morning,rest,evening'],
            'debt' => ['title' => 'required|string|max:150', 'amount' => 'required|integer|min:1|max:99999999999', 'paid' => 'required|integer|min:0|lte:amount'],
            'post' => ['title' => 'required|string|max:250', 'status' => 'required|in:idea,work,publish,done', 'notes' => 'nullable|string|max:5000'],
            'video' => ['title' => 'required|string|max:150', 'videoId' => 'required|string|regex:/^[A-Za-z0-9_-]{11}$/D'],
            'exercise' => ['title' => 'required|string|max:150', 'session' => 'required|uuid'],
            'word' => ['title' => 'required|string|max:200', 'translation' => 'required|string|max:250', 'done' => 'required|boolean'],
            'reward' => ['title' => 'required|string|max:150', 'target' => 'required|integer|min:1|max:999999'],
            'entry' => ['energy' => 'nullable|integer|between:1,5', 'feeling' => 'nullable|integer|between:1,5', 'result' => 'nullable|string|max:10000', 'nextStep' => 'nullable|string|max:10000', 'morning' => 'nullable|string|max:20000', 'evening' => 'nullable|string|max:20000', 'mood' => 'nullable|string|max:80'],
            'health' => ['steps' => 'nullable|integer|min:0|max:500000', 'bed' => 'nullable|required_with:wake|date_format:H:i|different:wake', 'wake' => 'nullable|required_with:bed|date_format:H:i', 'meals' => 'nullable|string|max:2000', 'workout' => 'nullable|string|max:2000'],
            'task' => ['title' => 'required|string|max:250', 'done' => 'required|boolean', 'time' => 'nullable|date_format:H:i'],
            'money' => ['label' => 'required|string|max:120', 'amount' => 'required|integer|min:1|max:99999999999', 'type' => 'required|in:income,expense,transfer'],
            'song' => ['title' => 'required|string|max:100', 'notes' => 'nullable|string|max:3000'],
        };
        $data = $r->validate($rules);
        if ($kind === 'stage') {
            abort_unless($date === Day::today(config('diary.timezone'))->toDateString(), 422, __('You can mark stages only for today.'));
            $data['at'] = now()->toIso8601String();
        }
        $values = ['date' => $date, 'data' => json_encode($data, JSON_THROW_ON_ERROR), 'updated_at' => now()];
        $keys = ['user_id' => $r->user()->id, 'kind' => $kind, 'source' => 'local'];
        if (in_array($kind, ['stage', 'exercise'])) {
            $ref = $kind === 'stage' ? $date.':'.$data['stage'] : $data['session'];
            DB::table('records')->insertOrIgnore(['ref' => $ref, 'created_at' => now()] + $keys + $values);
        } elseif (in_array($kind, ['entry', 'health'])) {
            DB::table('records')->upsert([['ref' => $date, 'created_at' => now()] + $keys + $values], ['user_id', 'source', 'kind', 'ref'], ['updated_at', 'data']);
        } elseif (isset($base['id'])) {
            abort_unless($this->records($r)->where($keys)->where('id', $base['id'])->update($values), 404);
        } else {
            DB::table('records')->insert($keys + $values + ['created_at' => now()]);
        }

        return ['ok' => true];
    }

    public function remove(Request $r, int $id)
    {
        abort_unless($this->records($r)->where('source', 'local')->where('id', $id)->delete(), 404);

        return ['ok' => true];
    }

    public function timer(Request $r)
    {
        $action = $r->validate(['action' => 'required|in:start,stop,cancel'])['action'];

        return DB::transaction(function () use ($r, $action) {
            $u = $r->user()->fresh();
            $now = time();
            if ($action === 'start') {
                abort_unless(User::whereKey($u->id)->whereNull('timer')->update(['timer' => $now]), 409);
            } else {
                abort_unless($u->timer && User::whereKey($u->id)->where('timer', $u->timer)->update(['timer' => null]), 409);
                if ($action === 'stop') {
                    $start = Day::createFromTimestamp($u->timer, config('diary.timezone'));
                    while ($start->timestamp < $now) {
                        $end = min($now, $start->addDay()->startOfDay()->timestamp);
                        DB::table('records')->insert(['user_id' => $u->id, 'kind' => 'timer', 'date' => $start->toDateString(), 'data' => json_encode(['seconds' => $end - $start->timestamp]), 'created_at' => now(), 'updated_at' => now()]);
                        $start = Day::createFromTimestamp($end, config('diary.timezone'));
                    }
                }
            }

            return ['ok' => true];
        });
    }

    public function widgetSummary(Request $r, SleepIndex $sleep)
    {
        $secret = $r->bearerToken();
        abort_unless(is_string($secret) && strlen($secret) === 64, 401);
        $token = WidgetToken::where('token_hash', hash('sha256', $secret))->where('activity_write', false)->whereNull('revoked_at')->first();
        abort_unless($token, 401);
        $owner = User::findOrFail($token->user_id);
        $zone = config('diary.timezone');
        $clock = Day::now($zone);
        $date = $clock->toDateString();
        $records = DB::table('records')->where('user_id', $owner->id);
        $nights = [];
        $night = null;
        $steps = null;
        foreach ((clone $records)->where('kind', 'health')->where('date', '<=', $date)->orderByDesc('date')->limit(8)->get() as $row) {
            $row->data = json_decode($row->data, true);
            if ($row->date === $date) {
                if (isset($row->data['steps'])) {
                    $steps = (int) $row->data['steps'];
                }
                $night = $this->night($row);
            } elseif ($previous = $this->night($row)) {
                $nights[] = $previous;
            }
        }
        $assessment = $night ? $sleep->calculate($night, $nights) : null;
        $records->where('date', $date);

        return response()->json([
            'date' => $date, 'timezone' => $zone, 'serverNow' => $clock->toIso8601String(),
            'locale' => $owner->preferences['locale'] ?? config('app.locale'), 'title' => $this->prefs($owner)['title'], 'greeting' => $owner->name,
            'steps' => $steps, 'sleep' => ['durationMinutes' => $night['durationMinutes'] ?? null, 'index' => $assessment['index'] ?? null, 'freshness' => $night ? 'fresh' : 'missing'],
            'tasksLeft' => (clone $records)->where('kind', 'task')->where('data->done', false)->count(),
            'dayClosed' => (clone $records)->where('kind', 'stage')->where('ref', $date.':evening')->exists(),
        ])->header('Cache-Control', 'private, no-store');
    }

    public function device(Request $r)
    {
        $input = $r->validate(['enable' => 'required|boolean', 'scope' => 'sometimes|in:activity,summary']);
        $id = $r->user()->id;
        $write = ($input['scope'] ?? 'activity') === 'activity';

        return DB::transaction(function () use ($id, $input, $write) {
            WidgetToken::where('user_id', $id)->where('activity_write', $write)->whereNull('revoked_at')->update(['revoked_at' => now()]);
            if (! $input['enable']) {
                return ['ok' => true];
            }
            $token = Str::random(64);
            WidgetToken::create(['user_id' => $id, 'token_hash' => hash('sha256', $token), 'activity_write' => $write]);

            return response()->json(['token' => $token])->header('Cache-Control', 'no-store');
        }, 3);
    }

    public function export(Request $r)
    {
        return response()->json(['settings' => $this->prefs($r->user()), 'records' => $this->records($r)->get()->map(function ($row) {
            $row->data = json_decode($row->data);

            return $row;
        }), 'activity' => DB::table('activity_days')->where('user_id', $r->user()->id)->get()], 200, ['Cache-Control' => 'no-store', 'Content-Disposition' => 'attachment; filename=diary.json'], JSON_UNESCAPED_UNICODE);
    }
}
