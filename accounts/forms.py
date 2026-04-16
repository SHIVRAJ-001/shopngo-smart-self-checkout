from django import forms
from django.contrib.auth.forms import UserCreationForm
from .models import User

I = {'class': 'form-control ss-input'}

class RegisterForm(UserCreationForm):
    email      = forms.EmailField(required=True, widget=forms.EmailInput(attrs={**I,'placeholder':'Email'}))
    first_name = forms.CharField(widget=forms.TextInput(attrs={**I,'placeholder':'First Name'}))
    last_name  = forms.CharField(widget=forms.TextInput(attrs={**I,'placeholder':'Last Name'}))
    phone      = forms.CharField(required=False, widget=forms.TextInput(attrs={**I,'placeholder':'Phone'}))

    class Meta:
        model  = User
        fields = ('username','first_name','last_name','email','phone','password1','password2')
        widgets = {'username': forms.TextInput(attrs={**I,'placeholder':'Username'})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['password1'].widget.attrs.update({**I,'placeholder':'Password'})
        self.fields['password2'].widget.attrs.update({**I,'placeholder':'Confirm Password'})

    def save(self, commit=True):
        user = super().save(commit=False)
        user.email = self.cleaned_data['email']
        user.first_name = self.cleaned_data['first_name']
        user.last_name  = self.cleaned_data['last_name']
        user.phone = self.cleaned_data.get('phone','')
        user.role  = 'CUSTOMER'
        if commit:
            user.save()
        return user
