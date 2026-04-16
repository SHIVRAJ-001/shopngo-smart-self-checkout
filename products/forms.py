from django import forms
from .models import Product

I = {"class":"form-control ss-input"}

class ProductForm(forms.ModelForm):
    class Meta:
        model  = Product
        fields = ("name","description","price","barcode","image","stock_quantity","category","is_active")
        widgets = {
            "name":          forms.TextInput(attrs=I),
            "description":   forms.Textarea(attrs={**I,"rows":3}),
            "price":         forms.NumberInput(attrs=I),
            "barcode":       forms.TextInput(attrs=I),
            "stock_quantity":forms.NumberInput(attrs=I),
            "category":      forms.TextInput(attrs=I),
        }
