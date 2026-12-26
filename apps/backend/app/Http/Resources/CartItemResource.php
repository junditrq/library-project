<?php

namespace App\Http\Resources;

use DateTimeInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartItemResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'book_id' => $this->book_id,
            'quantity' => $this->quantity,
            'return_date' => $this->return_date instanceof DateTimeInterface
                ? $this->return_date->format('Y-m-d')
                : $this->return_date,
            'subtotal' => $this->whenLoaded('book', fn() => number_format(
                $this->quantity * (float) $this->book->price,
                2,
                '.',
                ''
            )),
            'book' => BookResource::make($this->whenLoaded('book')),
        ];
    }
}
