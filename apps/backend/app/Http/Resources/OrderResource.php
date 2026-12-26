<?php

namespace App\Http\Resources;

use BackedEnum;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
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
            'status' => $this->status instanceof BackedEnum ? $this->status->value : $this->status,
            'payment_status' => $this->payment_status instanceof BackedEnum ? $this->payment_status->value : $this->payment_status,
            'payment_method' => $this->payment_method instanceof BackedEnum ? $this->payment_method->value : $this->payment_method,
            'delivery_address' => $this->delivery_address,
            'total_price' => $this->whenLoaded('items', fn() => number_format(
                $this->items->sum(fn($item) => $item->quantity * (float) $item->unit_price),
                2,
                '.',
                ''
            )),
            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
            'borrower' => UserResource::make($this->whenLoaded('borrower')),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
        ];
    }
}
