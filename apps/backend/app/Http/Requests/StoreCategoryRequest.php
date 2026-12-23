<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreCategoryRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'translations' => ['required', 'array:ar,en'],
            'translations.ar' => ['required', 'array'],
            'translations.ar.name' => ['required', 'string', 'max:150'],
            'translations.en' => ['required', 'array'],
            'translations.en.name' => ['required', 'string', 'max:150'],
        ];
    }
}
