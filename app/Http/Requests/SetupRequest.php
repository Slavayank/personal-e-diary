<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SetupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['locale' => 'sometimes|in:en,ru', 'name' => 'required|string|max:120', 'email' => 'required|email|max:254', 'password' => 'required|string|min:12|max:72|confirmed', 'token' => 'required|string|max:128'];
    }
}
