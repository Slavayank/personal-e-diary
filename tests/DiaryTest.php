<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class DiaryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    private function owner()
    {
        $this->actingAs(User::create(['name' => 'Test', 'email' => 'owner@example.test', 'password' => Str::random(32)]));
    }

    public function test_private_installation()
    {
        $this->getJson('/api/v1/state')->assertUnauthorized();
        $this->get('/setup')->assertNotFound();
        $token = Str::random(64);
        $pass = Str::random(24);
        DB::table('owner_installations')->update(['token_hash' => hash('sha256', $token)]);
        $this->get('/setup')->assertOk();
        $payload = ['name' => 'Test', 'email' => 'owner@example.test', 'password' => $pass, 'password_confirmation' => $pass, 'token' => $token];
        $this->post('/setup', $payload)->assertRedirect('/');
        $this->get('/')->assertOk();
        $this->getJson('/api/v1/state')->assertOk()->assertJsonCount(0, 'rows');
        $this->post('/logout')->assertRedirect('/login');
        $this->get('/setup')->assertNotFound();
        $this->post('/setup', $payload)->assertForbidden();
        $this->post('/login', ['email' => $payload['email'], 'password' => $pass])->assertRedirect('/');
        $this->assertDatabaseCount('users', 1);
    }

    public function test_language_setup_and_change(): void
    {
        $token = Str::random(64);
        $pass = Str::random(24);
        DB::table('owner_installations')->update(['token_hash' => hash('sha256', $token)]);
        $this->get('/setup')->assertSee('Interface language')->assertSee('lang="en"', false);
        $this->get('/setup?locale=ru')->assertSee('lang="ru"', false);
        $payload = ['locale' => 'ru', 'name' => 'Test', 'email' => 'owner@example.test', 'password' => $pass, 'password_confirmation' => $pass, 'token' => $token];
        $this->post('/setup', ['locale' => 'xx'] + $payload)->assertSessionHasErrors('locale');
        $this->post('/setup', $payload)->assertRedirect('/');
        $state = $this->getJson('/api/v1/state')->assertJsonPath('prefs.locale', 'ru')->json();
        $this->assertMatchesRegularExpression('/[а-я]/iu', $state['recipes']['breakfast'][0]['title']);
        $this->postJson('/api/v1/settings', ['locale' => 'en', 'title' => 'My Custom Title'] + $state['prefs'])->assertOk();
        $this->getJson('/api/v1/state')->assertJsonPath('prefs.locale', 'en')->assertJsonPath('prefs.title', 'My Custom Title');
        $this->post('/logout');
        $this->get('/login')->assertSee('lang="en"', false);
    }

    public function test_day_and_score()
    {
        $this->owner();
        $state = '/api/v1/state?date=2025-01-04';
        $prefs = $this->getJson($state)->json('prefs');
        $this->postJson('/api/v1/settings', ['game' => true, 'title' => 'Journal'] + $prefs)->assertOk();
        for ($i = 1; $i <= 4; $i++) {
            $this->postJson('/api/v1/record', ['kind' => 'health', 'date' => '2025-01-0'.$i, 'steps' => 10000, 'bed' => '23:30', 'wake' => '07:30'])->assertOk();
        }
        $day = ['date' => '2025-01-04'];
        foreach (['First', 'Updated'] as $text) {
            $this->postJson('/api/v1/record', $day + ['kind' => 'entry', 'morning' => $text])->assertOk();
        }
        $this->postJson('/api/v1/record', $day + ['kind' => 'task', 'title' => 'Test', 'done' => true])->assertOk();
        $this->postJson('/api/v1/record', $day + ['kind' => 'money', 'amount' => 1250, 'label' => 'Lunch', 'type' => 'expense'])->assertOk();
        $this->getJson($state)->assertJsonCount(7, 'rows')->assertJsonPath('rows.3.sleep.index', 100)->assertJsonPath('rows.4.data.morning', 'Updated')->assertJsonPath('points.2025-01-04', 3)->assertJsonPath('prefs.title', 'Journal');
        $this->getJson('/api/v1/export')->assertJsonCount(7, 'records')->assertDontSee('password');
        $this->deleteJson('/api/v1/record/'.DB::table('records')->where('kind', 'task')->value('id'))->assertOk();
        $this->getJson($state)->assertJsonPath('points.2025-01-04', 2);
        $this->postJson('/api/v1/record', $day + ['kind' => 'money', 'amount' => -2])->assertUnprocessable();
    }

    public function test_timer_and_upload()
    {
        $this->owner();
        $this->postJson('/api/v1/timer', ['action' => 'start'])->assertOk();
        $this->postJson('/api/v1/timer', ['action' => 'start'])->assertConflict();
        DB::table('users')->update(['timer' => time() - 90]);
        $this->postJson('/api/v1/timer', ['action' => 'stop'])->assertOk();
        $this->assertDatabaseHas('records', ['kind' => 'timer']);
        $token = $this->postJson('/api/v1/device', ['enable' => true])->assertOk()->json('token');
        $body = ['days' => [['date' => today()->toDateString(), 'apps' => ['code.exe' => 9000], 'sites' => []]]];
        for ($i = 0; $i < 2; $i++) {
            $this->withToken($token)->postJson('/api/v1/activity', $body)->assertNoContent();
        }
        $this->getJson('/api/v1/tracker')->assertJsonPath('days.0.totalMs', 9000);
        $this->postJson('/api/v1/device', ['enable' => false])->assertOk();
        $this->withToken($token)->postJson('/api/v1/activity', $body)->assertUnauthorized();
    }

    public function test_imports()
    {
        $this->owner();
        foreach (['todoist', 'tmon', 'mistral'] as $s) {
            config(["services.$s.token" => Str::random(32)]);
        }
        Http::fake(['*/tasks*' => Http::response(['results' => [['id' => '1', 'content' => 'Example', 'due' => ['date' => '2025-01-01']]]]),
            '*/accounts*' => Http::response([['id' => 1, 'name' => 'Test', 'balance' => 1, 'currency' => 'RUB']]),
            '*/transactions*' => Http::response(['last_page' => 1, 'current_page' => 1, 'data' => [['amount' => -5, 'date' => '2025-01-01', 'from_account_id' => 1], ['amount' => 50, 'type' => 'transfer', 'date' => '2025-01-01']]]),
            '*/chat/completions' => Http::response(['choices' => [['message' => ['content' => 'OK']]]])]);
        foreach (['todoist', 'tmon', 'todoist', 'tmon'] as $source) {
            $this->postJson('/api/v1/sync', ['source' => $source, 'month' => '2025-01'])->assertOk()->assertJsonPath('count', 1);
        }
        $this->assertDatabaseCount('records', 2);
        $this->postJson('/api/v1/ask', ['message' => 'Hello'])->assertJsonPath('answer', 'OK');
    }

    public function test_starter_modules_and_ownership(): void
    {
        $this->owner();
        $day = ['date' => today()->toDateString()];
        $prefs = $this->getJson('/api/v1/state')->assertJsonCount(0, 'rows')->json('prefs');
        $this->postJson('/api/v1/settings', ['game' => true] + $prefs)->assertOk();
        foreach (['morning', 'morning', 'rest', 'evening'] as $stage) {
            $this->postJson('/api/v1/record', $day + ['kind' => 'stage', 'stage' => $stage])->assertOk();
        }
        $this->assertDatabaseCount('records', 3);
        $this->postJson('/api/v1/record', ['kind' => 'stage', 'date' => '2024-01-01', 'stage' => 'rest'])->assertUnprocessable();
        $this->postJson('/api/v1/record', $day + ['kind' => 'debt', 'amount' => 100, 'paid' => 120, 'title' => 'Example'])->assertUnprocessable();
        $this->postJson('/api/v1/record', $day + ['kind' => 'video', 'title' => 'Example', 'videoId' => 'invalid/link'])->assertUnprocessable();
        $session = (string) Str::uuid();
        foreach ([['exercise', ['session' => $session]], ['exercise', ['session' => $session]], ['post', ['status' => 'done']], ['word', ['translation' => 'Example', 'done' => false]], ['reward', ['target' => 20]], ['debt', ['amount' => 300, 'paid' => 120]]] as [$kind,$data]) {
            $this->postJson('/api/v1/record', $day + ['kind' => $kind, 'title' => 'Example'] + $data)->assertOk();
        }
        $this->getJson('/api/v1/state')->assertJsonCount(8, 'rows')->assertJsonPath('world.cat', 55)->assertJsonPath('world.wizard', 55);
        $this->actingAs(User::create(['name' => 'Other', 'email' => 'other@example.test', 'password' => Str::random(32)]));
        $this->getJson('/api/v1/state')->assertJsonCount(0, 'rows');
    }

    public function test_widget_permissions_and_summary()
    {
        $this->owner();
        $url = '/api/v1/widget/summary';
        $this->getJson($url)->assertUnauthorized();
        $key = $this->postJson('/api/v1/device', ['scope' => 'summary', 'enable' => true])->json('token');
        $write = $this->postJson('/api/v1/device', ['scope' => 'activity', 'enable' => true])->json('token');
        $this->withToken($write)->getJson($url)->assertUnauthorized();
        $this->withToken($key)->postJson('/api/v1/activity', [])->assertUnauthorized();
        $this->withToken($key)->getJson($url)->assertOk()->assertJsonPath('steps', null)->assertJsonPath('dayClosed', false);
        $day = ['date' => today()->toDateString()];
        $this->postJson('/api/v1/record', $day + ['kind' => 'task', 'title' => 'Private note', 'done' => false])->assertOk();
        $this->postJson('/api/v1/record', $day + ['kind' => 'health', 'steps' => '0', 'bed' => '23:30', 'wake' => '07:00'])->assertOk();
        $this->postJson('/api/v1/record', $day + ['kind' => 'stage', 'stage' => 'evening'])->assertOk();
        $this->postJson('/api/v1/device', ['scope' => 'activity', 'enable' => false])->assertOk();
        $this->withToken($key)->getJson($url)->assertOk()->assertJsonPath('steps', 0)->assertJsonPath('sleep.durationMinutes', 450)->assertJsonPath('dayClosed', true)->assertJsonPath('tasksLeft', 1)->assertDontSee('Private note')->assertDontSee('email');
        $this->postJson('/api/v1/device', ['scope' => 'summary', 'enable' => false]);
        $this->withToken($key)->getJson($url)->assertUnauthorized();
    }
}
