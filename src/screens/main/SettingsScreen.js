import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { authService } from '../../firebase/config';
import { logout } from '../../redux/slices/authSlice';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const SettingsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: async () => {
          await authService.signOut();
          dispatch(logout());
      }}
    ]);
  };

  const SettingItem = ({ icon, title, color = Colors.text, onPress }) => (
    <TouchableOpacity style={styles.item} onPress={onPress}>
      <View style={styles.itemLeft}>
        <Icon name={icon} size={22} color={color} />
        <Text style={[styles.itemTitle, { color }]}>{title}</Text>
      </View>
      <Icon name="chevron-forward" size={18} color="#ccc" />
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.headerTitle}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <SettingItem
          icon="person-outline"
          title="Edit Profile"
          onPress={() => navigation.navigate('Profile', { screen: 'EditProfile', params: { profile: user } })}
        />
        <SettingItem
          icon="notifications-outline"
          title="Notifications"
          onPress={() => navigation.navigate('NotificationSettings')}
        />
        <SettingItem icon="lock-closed-outline" title="Privacy" />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support & About</Text>
        <SettingItem icon="help-circle-outline" title="Help Center" />
        <SettingItem icon="information-circle-outline" title="About Social Connect" />
      </View>

      <View style={styles.section}>
        <SettingItem icon="log-out-outline" title="Log Out" color={Colors.error} onPress={handleLogout} />
      </View>

      <Text style={styles.version}>Version 1.0.0 (Internal Alpha)</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fafafa' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', padding: 20, paddingTop: 60, color: '#000' },
  section: { backgroundColor: '#fff', borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: '#eee', marginBottom: 25 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#8e8e8e', marginLeft: 20, marginTop: 15, marginBottom: 10, textTransform: 'uppercase' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  itemLeft: { flexDirection: 'row', alignItems: 'center' },
  itemTitle: { fontSize: 16, marginLeft: 15 },
  version: { textAlign: 'center', color: '#ccc', fontSize: 12, marginBottom: 30 }
});

export default SettingsScreen;
