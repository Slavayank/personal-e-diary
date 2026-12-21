<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SetupToken extends Command
{
    protected $signature = 'diary:setup-token';

    protected $description = 'Issue or rotate a single-use token for initial owner setup';

    public function handle(): int
    {
        $token = DB::transaction(function (): ?string {
            $installation = DB::table('owner_installations')->where('id', 1)->lockForUpdate()->firstOrFail();
            if ($installation->consumed_at !== null || User::query()->exists()) {
                return null;
            }
            $token = Str::random(64);
            DB::table('owner_installations')->where('id', 1)->update(['token_hash' => hash('sha256', $token)]);

            return $token;
        }, 3);
        if ($token === null) {
            $this->error('Owner installation is already complete.');

            return self::FAILURE;
        }
        $this->line($token);

        return self::SUCCESS;
    }
}
