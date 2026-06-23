from rest_framework import viewsets, filters, permissions
from django_filters.rest_framework import DjangoFilterBackend
from apps.products.models import Category, Brand, Product, EquipmentOption
from apps.products.serializers import (
    CategorySerializer, BrandSerializer, ProductSerializer, EquipmentOptionSerializer
)
from apps.products.permissions import IsAdminOrReadOnly

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'slug']

class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'slug']

class EquipmentOptionViewSet(viewsets.ModelViewSet):
    queryset = EquipmentOption.objects.all()
    serializer_class = EquipmentOptionSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'description']

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_active=True).prefetch_related('images', 'variants', 'equipment_options')
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'brand', 'is_featured', 'is_best_seller', 'slug']
    search_fields = ['name', 'sku', 'description', 'specifications']
    ordering_fields = ['price', 'created_at']
