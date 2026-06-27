import React from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Formik } from 'formik';
import { useDispatch, useSelector } from 'react-redux';
import { authService, db } from '../../firebase/config';
import { setUser } from '../../redux/slices/authSlice';
import CustomInput from '../../components/common/CustomInput';

const SignupScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const [loading, setLoading] = React.useState(false);

  const handleSignup = async (values) => {
    console.log("HANDLE SIGNUP STARTED");
    setLoading(true);
    try {
      const response = await authService.createUserWithEmailAndPassword(values.email, values.password);
      if (response.user) {
        await response.user.updateProfile({ displayName: values.fullName });
        await db.collection('users').doc(response.user.uid).set({
          uid: response.user.uid,
          fullName: values.fullName,
          email: values.email,
          createdAt: new Date().toISOString(),
        });
        dispatch(setUser({ uid: response.user.uid, email: response.user.email, displayName: values.fullName }));
      }
    } catch (error) {
      Alert.alert('Signup Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="always">
      <Text style={styles.title}>Social Connect</Text>
      <Text style={styles.subtitle}>Fill details to join us</Text>

      <Formik
        initialValues={{ fullName: '', email: '', password: '' }}
        onSubmit={(values) => handleSignup(values)}
      >
        {({ handleChange, values, handleSubmit }) => (
          <View style={styles.form}>
            <CustomInput placeholder="Full Name" onChangeText={handleChange('fullName')} value={values.fullName} />
            <CustomInput placeholder="Email Address" onChangeText={handleChange('email')} value={values.email} keyboardType="email-address" />
            <CustomInput placeholder="Password" onChangeText={handleChange('password')} value={values.password} secureTextEntry />

            <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create Account</Text>}
            </TouchableOpacity>
          </View>
        )}
      </Formik>

      <TouchableOpacity onPress={() => navigation.navigate('Login')} style={{marginTop: 20}}>
        <Text style={styles.footer}>Already have an account? <Text style={{color: '#007AFF', fontWeight:'bold'}}>Log In</Text></Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 25, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#000', marginBottom: 5 },
  subtitle: { fontSize: 16, color: '#8e8e8e', marginBottom: 30 },
  form: { width: '100%' },
  btn: { backgroundColor: '#007AFF', height: 50, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  footer: { color: '#8e8e8e' }
});

export default SignupScreen;
