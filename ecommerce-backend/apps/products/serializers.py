from rest_framework import serializers
from apps.products.models import Category, Brand, Product, ProductImage, ProductVariant, EquipmentOption

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ('id', 'name', 'slug', 'parent', 'icon')

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ('id', 'name', 'slug', 'logo', 'description')

class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ('id', 'image', 'alt_text', 'is_main')

class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ('id', 'sku', 'price', 'stock', 'specifications')

class EquipmentOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = EquipmentOption
        fields = ('id', 'name', 'price', 'description', 'is_active')

class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    brand = BrandSerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    equipment_options = EquipmentOptionSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = (
            'id', 'sku', 'name', 'slug', 'short_description', 'description',
            'brand', 'category', 'manufacturer', 'country_origin', 'price',
            'sale_price', 'cost_price', 'stock', 'minimum_stock', 'weight',
            'dimensions', 'warranty', 'datasheet', 'specifications',
            'is_active', 'is_featured', 'is_best_seller', 'images', 'variants',
            'equipment_options', 'created_at'
        )
