import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '@/components/common/AppHeader';
import { Button } from '@/components/common/Button';
import { Colors } from '@/theme/colors';
import { Spacing, BorderRadius } from '@/theme/spacing';
import { Typography } from '@/theme/typography';
import { Validators } from '@/utils/validation';
import { purchaseService, PurchaseData } from '@/services/purchaseService';

interface FormField {
  value: string;
  error: string;
  touched: boolean;
}

interface FormState {
  company: FormField;
  vatNumber: FormField;
  orderNumber: FormField;
  date: FormField;
  unit: FormField;
  openingBalance: FormField;
  litres: FormField;
  pricePerLitre: FormField;
  invoiceNumber: FormField;
}

const initialFormState: FormState = {
  company: { value: '', error: '', touched: false },
  vatNumber: { value: '', error: '', touched: false },
  orderNumber: { value: '', error: '', touched: false },
  date: { value: new Date().toISOString().split('T')[0], error: '', touched: false },
  unit: { value: '', error: '', touched: false },
  openingBalance: { value: '', error: '', touched: false },
  litres: { value: '', error: '', touched: false },
  pricePerLitre: { value: '', error: '', touched: false },
  invoiceNumber: { value: '', error: '', touched: false },
};

interface NewPurchaseScreenProps {
  onBack?: () => void;
  onSuccess?: (data: PurchaseData) => void;
}

export function NewPurchaseScreen({ onBack, onSuccess }: NewPurchaseScreenProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (fieldName: keyof FormState, value: string) => {
    setForm(prev => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        value,
        touched: true,
        error: '',
      },
    }));
  };

  const validateField = (fieldName: keyof FormState, value: string): string => {
    switch (fieldName) {
      case 'company':
        const companyResult = Validators.required(value, 'Company');
        return companyResult.isValid ? '' : companyResult.error || '';
      
      case 'vatNumber':
        if (!value) return '';
        const vatResult = Validators.isValidVAT(value);
        return vatResult.isValid ? '' : vatResult.error || '';
      
      case 'orderNumber':
        const orderResult = Validators.required(value, 'Order Number');
        return orderResult.isValid ? '' : orderResult.error || '';
      
      case 'date':
        const dateRequiredResult = Validators.required(value, 'Date');
        if (!dateRequiredResult.isValid) return dateRequiredResult.error || '';
        const dateValidResult = Validators.isValidDate(value, 'Date');
        return dateValidResult.isValid ? '' : dateValidResult.error || '';
      
      case 'unit':
        const unitResult = Validators.required(value, 'Unit');
        return unitResult.isValid ? '' : unitResult.error || '';
      
      case 'openingBalance':
        const obRequiredResult = Validators.required(value, 'Opening Balance');
        if (!obRequiredResult.isValid) return obRequiredResult.error || '';
        const obNumResult = Validators.isNumber(value, 'Opening Balance');
        return obNumResult.isValid ? '' : obNumResult.error || '';
      
      case 'litres':
        const litresRequiredResult = Validators.required(value, 'Litres');
        if (!litresRequiredResult.isValid) return litresRequiredResult.error || '';
        const litresPosResult = Validators.isPositiveNumber(value, 'Litres');
        return litresPosResult.isValid ? '' : litresPosResult.error || '';
      
      case 'pricePerLitre':
        const priceRequiredResult = Validators.required(value, 'Price per Litre');
        if (!priceRequiredResult.isValid) return priceRequiredResult.error || '';
        const pricePosResult = Validators.isPositiveNumber(value, 'Price per Litre');
        return pricePosResult.isValid ? '' : pricePosResult.error || '';
      
      case 'invoiceNumber':
        const invoiceResult = Validators.required(value, 'Invoice Number');
        return invoiceResult.isValid ? '' : invoiceResult.error || '';
      
      default:
        return '';
    }
  };

  const handleBlur = (fieldName: keyof FormState) => {
    const error = validateField(fieldName, form[fieldName].value);
    setForm(prev => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        error,
        touched: true,
      },
    }));
  };

  const validateAllFields = (): boolean => {
    let isValid = true;
    const newForm = { ...form };

    (Object.keys(form) as (keyof FormState)[]).forEach(fieldName => {
      const error = validateField(fieldName, form[fieldName].value);
      newForm[fieldName] = {
        ...newForm[fieldName],
        error,
        touched: true,
      };
      if (error) isValid = false;
    });

    setForm(newForm);
    return isValid;
  };

  const calculateTotal = (): number => {
    const litres = parseFloat(form.litres.value) || 0;
    const price = parseFloat(form.pricePerLitre.value) || 0;
    return litres * price;
  };

  const handleSubmit = async () => {
    if (!validateAllFields()) {
      Alert.alert('Validation Error', 'Please fix the errors in the form before submitting.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await purchaseService.savePurchase({
        company: form.company.value,
        vatNumber: form.vatNumber.value,
        orderNumber: form.orderNumber.value,
        date: form.date.value,
        unit: form.unit.value,
        openingBalance: parseFloat(form.openingBalance.value),
        litres: parseFloat(form.litres.value),
        pricePerLitre: parseFloat(form.pricePerLitre.value),
        invoiceNumber: form.invoiceNumber.value,
      });

      if (result.success && result.data) {
        Alert.alert(
          'Success',
          'Purchase has been saved successfully.',
          [
            {
              text: 'OK',
              onPress: () => {
                setForm(initialFormState);
                onSuccess?.(result.data!);
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to save purchase. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalAmount = calculateTotal();

  return (
    <View style={styles.container}>
      <AppHeader
        title="New Purchase"
        showBackButton
        onBackPress={onBack}
      />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Purchase Details</Text>

            {/* Company */}
            <FormInput
              label="Company"
              value={form.company.value}
              onChangeText={(text) => updateField('company', text)}
              onBlur={() => handleBlur('company')}
              error={form.company.touched ? form.company.error : ''}
              placeholder="Enter company name"
              icon="business-outline"
            />

            {/* VAT Number */}
            <FormInput
              label="VAT Number"
              value={form.vatNumber.value}
              onChangeText={(text) => updateField('vatNumber', text)}
              onBlur={() => handleBlur('vatNumber')}
              error={form.vatNumber.touched ? form.vatNumber.error : ''}
              placeholder="Enter VAT number"
              icon="document-text-outline"
              keyboardType="numeric"
              optional
            />

            {/* Order Number */}
            <FormInput
              label="Order Number"
              value={form.orderNumber.value}
              onChangeText={(text) => updateField('orderNumber', text)}
              onBlur={() => handleBlur('orderNumber')}
              error={form.orderNumber.touched ? form.orderNumber.error : ''}
              placeholder="Enter order number"
              icon="receipt-outline"
            />

            {/* Date */}
            <FormInput
              label="Date"
              value={form.date.value}
              onChangeText={(text) => updateField('date', text)}
              onBlur={() => handleBlur('date')}
              error={form.date.touched ? form.date.error : ''}
              placeholder="YYYY-MM-DD"
              icon="calendar-outline"
            />

            {/* Unit */}
            <FormInput
              label="Unit"
              value={form.unit.value}
              onChangeText={(text) => updateField('unit', text)}
              onBlur={() => handleBlur('unit')}
              error={form.unit.touched ? form.unit.error : ''}
              placeholder="Enter unit name"
              icon="cube-outline"
            />

            {/* Opening Balance */}
            <FormInput
              label="Opening Balance (L)"
              value={form.openingBalance.value}
              onChangeText={(text) => updateField('openingBalance', text)}
              onBlur={() => handleBlur('openingBalance')}
              error={form.openingBalance.touched ? form.openingBalance.error : ''}
              placeholder="Enter opening balance"
              icon="speedometer-outline"
              keyboardType="numeric"
            />

            {/* Litres */}
            <FormInput
              label="Litres"
              value={form.litres.value}
              onChangeText={(text) => updateField('litres', text)}
              onBlur={() => handleBlur('litres')}
              error={form.litres.touched ? form.litres.error : ''}
              placeholder="Enter litres purchased"
              icon="water-outline"
              keyboardType="numeric"
            />

            {/* Price per Litre */}
            <FormInput
              label="Price per Litre (R)"
              value={form.pricePerLitre.value}
              onChangeText={(text) => updateField('pricePerLitre', text)}
              onBlur={() => handleBlur('pricePerLitre')}
              error={form.pricePerLitre.touched ? form.pricePerLitre.error : ''}
              placeholder="Enter price per litre"
              icon="pricetag-outline"
              keyboardType="numeric"
            />

            {/* Invoice Number */}
            <FormInput
              label="Invoice Number"
              value={form.invoiceNumber.value}
              onChangeText={(text) => updateField('invoiceNumber', text)}
              onBlur={() => handleBlur('invoiceNumber')}
              error={form.invoiceNumber.touched ? form.invoiceNumber.error : ''}
              placeholder="Enter invoice number"
              icon="document-outline"
            />
          </View>

          {/* Total Card */}
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalAmount}>
              R {totalAmount.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>

          {/* Submit Button */}
          <Button
            title={isSubmitting ? 'Submitting...' : 'Submit Purchase'}
            onPress={handleSubmit}
            disabled={isSubmitting}
            loading={isSubmitting}
            style={styles.submitButton}
          />

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur: () => void;
  error?: string;
  placeholder?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'decimal-pad';
  optional?: boolean;
}

function FormInput({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  placeholder,
  icon,
  keyboardType = 'default',
  optional = false,
}: FormInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={inputStyles.container}>
      <View style={inputStyles.labelRow}>
        <Text style={inputStyles.label}>{label}</Text>
        {optional && <Text style={inputStyles.optional}>(Optional)</Text>}
      </View>
      <View
        style={[
          inputStyles.inputContainer,
          isFocused && inputStyles.inputContainerFocused,
          error && inputStyles.inputContainerError,
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={error ? Colors.status.error : isFocused ? Colors.primary : Colors.text.light}
            style={inputStyles.icon}
          />
        )}
        <TextInput
          style={inputStyles.textInput}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            onBlur();
          }}
          placeholder={placeholder}
          placeholderTextColor={Colors.text.light}
          keyboardType={keyboardType}
          autoCapitalize="none"
        />
      </View>
      {error ? (
        <View style={inputStyles.errorContainer}>
          <Ionicons name="alert-circle" size={14} color={Colors.status.error} />
          <Text style={inputStyles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const inputStyles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  label: {
    ...Typography.bodySemiBold,
    color: Colors.text.primary,
  },
  optional: {
    ...Typography.caption,
    color: Colors.text.light,
    marginLeft: Spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    minHeight: 52,
  },
  inputContainerFocused: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: Colors.status.error,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  textInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text.primary,
    paddingVertical: Spacing.md,
    outlineStyle: 'none',
  } as any,
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    marginLeft: Spacing.xs,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text.primary,
    marginBottom: Spacing.xl,
  },
  totalCard: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
  totalLabel: {
    ...Typography.body,
    color: Colors.white,
    opacity: 0.8,
  },
  totalAmount: {
    ...Typography.h1,
    color: Colors.white,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  submitButton: {
    marginTop: Spacing.xl,
  },
  bottomSpacer: {
    height: Spacing.huge,
  },
});
