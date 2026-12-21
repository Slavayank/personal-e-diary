<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['user_id', 'token_hash', 'revoked_at', 'activity_write'])]
#[Hidden(['token_hash'])]
class WidgetToken extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return ['revoked_at' => 'immutable_datetime', 'activity_write' => 'boolean'];
    }
}
