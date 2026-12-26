<?php

namespace App\Http\Resources;

use BackedEnum;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookResource extends JsonResource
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
            'category_id' => $this->category_id,
            'available_quantity' => $this->available_quantity,
            'price' => $this->price,
            'title' => $this->when($this->relationLoaded('translations'), $translation?->title),
            'author_name' => $this->when($this->relationLoaded('translations'), $translation?->author_name),
            'description' => $this->when($this->relationLoaded('translations'), $translation?->description),
            'category' => CategoryResource::make($this->whenLoaded('category')),
        ];
    }
}
