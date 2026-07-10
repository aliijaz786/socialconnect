import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSelector } from 'react-redux';
import { db } from '../../firebase/config';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const NotificationSettingsScreen = ({ navigation }) => {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    pushNotifications: true,
    newFollowers: true,
    likes: true,
    comments: true,
    messages: true,
  });

  useEffect(() => {
    const fetchSettings = async () => {
      if (!user?.uid) return;
      try {
        const doc = await db.collection('users').doc(user.uid).get();
        if (doc.exists && doc.data().notificationSettings) {
          setSettings(doc.data().notificationSettings);
        }
      } catch (error) {
        console.error("Error fetching notification settings:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [user]);

  const toggleSetting = async (key) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    setSettings(newSettings);

    try {
      await db.collection('users').doc(user.uid).update({
        notificationSettings: newSettings
      });
    } catch (error) {
      console.error("Error updating settings:", error);
    }
  };

  const SettingRow = ({ title, subTitle, value, onValueChange, isMain = false }) => (
    <View style={[styles.row, isMain && styles.mainRow]}>
      <View style={styles.textContainer}>
        <Text style={[styles.title, isMain && styles.mainTitle]}>{title}</Text>
        {subTitle && <Text style={styles.subTitle}>{subTitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#ddd', true: Colors.primary }}
        thumbColor={Platform.OS === 'android' ? '#fff' : ''}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-back" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionHeader}>Push Notifications</Text>
        <SettingRow
          title="Pause All"
          subTitle="Temporarily pause push notifications"
          value={!settings.pushNotifications}
          onValueChange={() => toggleSetting('pushNotifications')}
          isMain
        />

        <View style={styles.divider} />

        <Text style={styles.sectionHeader}>Activity Notifications</Text>
        <SettingRow
          title="New Followers"
          value={settings.newFollowers}
          onValueChange={() => toggleSetting('newFollowers')}
        />
        <SettingRow
          title="Likes"
          value={settings.likes}
          onValueChange={() => toggleSetting('likes')}
        />
        <SettingRow
          title="Comments"
          value={settings.comments}
          onValueChange={() => toggleSetting('comments')}
        />
        <SettingRow
          title="Direct Messages"
          value={settings.messages}
          onValueChange={() => toggleSetting('messages')}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingTop: 50,
    paddingBottom: 15,
    borderBottomWidth: 0.5,
    borderColor: '#efefef'
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  content: { paddingVertical: 10 },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginLeft: 15,
    marginTop: 20,
    marginBottom: 10
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderColor: '#f0f0f0'
  },
  mainRow: { backgroundColor: '#f9f9f9', marginTop: 5 },
  textContainer: { flex: 1, marginRight: 10 },
  title: { fontSize: 16, color: Colors.text },
  mainTitle: { fontWeight: '600' },
  subTitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 10, backgroundColor: '#fafafa', marginVertical: 10 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});

export default NotificationSettingsScreen;
