from rest_framework import serializers
from apps.orders.models import Address, Coupon, CartItem, Cart, Wishlist, OrderItem, Order
from apps.products.serializers import ProductSerializer, ProductVariantSerializer, EquipmentOptionSerializer

class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = '__all__'
        read_only_fields = ('user',)

class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = '__all__'

class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    variant = ProductVariantSerializer(read_only=True)
    equipment_options = EquipmentOptionSerializer(many=True, read_only=True)
    product_id = serializers.UUIDField(write_only=True)
    variant_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = CartItem
        fields = ('id', 'product', 'variant', 'quantity', 'equipment_options', 'product_id', 'variant_id')

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ('id', 'items', 'created_at', 'updated_at')

class WishlistSerializer(serializers.ModelSerializer):
    products = ProductSerializer(many=True, read_only=True)

    class Meta:
        model = Wishlist
        fields = ('id', 'products')

class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    variant = ProductVariantSerializer(read_only=True)
    equipment_options = EquipmentOptionSerializer(many=True, read_only=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'variant', 'quantity', 'price', 'equipment_options', 'tax', 'discount', 'subtotal')

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    address = AddressSerializer(read_only=True)
    address_id = serializers.UUIDField(write_only=True)
    coupon_code = serializers.CharField(write_only=True, required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = Order
        fields = (
            'id', 'status', 'address', 'address_id', 'coupon_code', 'total_amount',
            'tax_amount', 'shipping_cost', 'discount_amount', 'final_amount',
            'items', 'created_at', 'updated_at'
        )
        read_only_fields = (
            'id', 'status', 'total_amount', 'tax_amount', 'shipping_cost',
            'discount_amount', 'final_amount', 'created_at', 'updated_at'
        )
