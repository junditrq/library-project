<?php

namespace App\Http\Resources;

use BackedEnum;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $translation = null;

        if ($this->relationLoaded('translations')) {
            $locale = app()->getLocale();
            $translation = $this->translations->first(function ($item) use ($locale) {
                $itemLocale = $item->locale instanceof BackedEnum ? $item->locale->value : $item->locale;

                return $itemLocale === $locale;
            }) ?? $this->translations->first();
        }

        return [
            'id' => $this->id,
            'name' => $this->when($this->relationLoaded('translations'), $translation?->name),
        ];
    }
}
