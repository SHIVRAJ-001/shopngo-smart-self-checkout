from django.urls import path
from . import views

app_name = "products"

urlpatterns = [
    path("",                                  views.product_list,          name="list"),
    path("scan/",                             views.scan_page,             name="scan"),
    path("barcodes/",                         views.barcode_guide,         name="barcodes"),
    path("api/barcode/<str:barcode>/",        views.barcode_api,           name="barcode_api"),
    path("api/save-scanned/",                 views.admin_save_scanned,    name="save_scanned"),
    path("manage/",                           views.admin_product_list,    name="admin_list"),
    path("manage/add/",                       views.admin_product_add,     name="admin_add"),
    path("manage/quick-add/",                 views.admin_product_quick_add, name="admin_quick_add"),
    path("manage/quick-add/<str:barcode>/",   views.admin_product_quick_add, name="admin_quick_add_bc"),
    path("manage/<int:pk>/edit/",             views.admin_product_edit,    name="admin_edit"),
    path("manage/<int:pk>/delete/",           views.admin_product_delete,  name="admin_delete"),
]
