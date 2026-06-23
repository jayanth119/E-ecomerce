from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.products.views import CategoryViewSet, BrandViewSet, ProductViewSet, EquipmentOptionViewSet

router = DefaultRouter()
router.register('products', ProductViewSet, basename='product')
router.register('categories', CategoryViewSet, basename='category')
router.register('brands', BrandViewSet, basename='brand')
router.register('equipment-options', EquipmentOptionViewSet, basename='equipment-option')

urlpatterns = [
    path('', include(router.urls)),
]
