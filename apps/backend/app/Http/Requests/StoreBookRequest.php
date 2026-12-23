<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBookRequest extends FormRequest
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
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'available_quantity' => ['required', 'integer', 'min:0'],
            'price' => ['required', 'numeric', 'decimal:0,2', 'min:0'],
            'translations' => ['required', 'array:ar,en'],
            'translations.ar' => ['required', 'array'],
            'translations.ar.title' => ['required', 'string', 'max:255'],
            'translations.ar.author_name' => ['required', 'string', 'max:255'],
            'translations.ar.description' => ['nullable', 'string'],
            'translations.en' => ['required', 'array'],
            'translations.en.title' => ['required', 'string', 'max:255'],
            'translations.en.author_name' => ['required', 'string', 'max:255'],
            'translations.en.description' => ['nullable', 'string'],
        ];
    }
}
