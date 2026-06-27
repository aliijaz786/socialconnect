import React from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';
import { responsiveHeight, responsiveWidth, responsiveFontSize } from 'react-native-responsive-dimensions';
import Colors from '../../theme/Colors';

const CustomInput = ({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  touched,
  secureTextEntry,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'none',
  ...props
}) => {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputContainer,
        touched && error ? styles.inputError : null
      ]}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          secureTextEntry={secureTextEntry}
          placeholder={placeholder}
          placeholderTextColor={Colors.textSecondary}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          {...props}
        />
      </View>
      {touched && error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: responsiveHeight(2),
  },
  label: {
    fontSize: responsiveFontSize(1.8),
    color: Colors.text,
    marginBottom: responsiveHeight(0.5),
    fontWeight: '600',
  },
  inputContainer: {
    height: responsiveHeight(6),
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: responsiveWidth(3),
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  input: {
    fontSize: responsiveFontSize(1.8),
    color: Colors.text,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    color: Colors.error,
    fontSize: responsiveFontSize(1.4),
    marginTop: responsiveHeight(0.5),
  },
});

export default CustomInput;
