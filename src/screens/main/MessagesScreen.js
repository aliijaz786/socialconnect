import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useSelector } from 'react-redux';
import { db } from '../../firebase/config';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const MessagesScreen = ({ navigation }) => {
  const { user } = useSelector((state) => state.auth);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [otherUserNames, setOtherUserNames] = useState({});

  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = db.collection('chats')
      .where('users', 'array-contains', user.uid)
      .onSnapshot(async snapshot => {
        if (!snapshot) {
          setLoading(false);
          return;
        }

        const chatList = snapshot.docs.map(doc => {
          const data = doc.data();
          const otherUserId = data.users.find(id => id !== user.uid);
          return {
            id: doc.id,
            ...data,
            otherUserId
          };
        }).filter(chat => chat.lastMessage && chat.lastMessage !== '');

        // Fetch names for other users
        const names = { ...otherUserNames };
        let updated = false;
        await Promise.all(chatList.map(async (chat) => {
          if (!names[chat.otherUserId]) {
            try {
              const userDoc = await db.collection('users').doc(chat.otherUserId).get();
              if (userDoc.exists) {
                names[chat.otherUserId] = userDoc.data().fullName;
                updated = true;
              }
            } catch (e) {
              console.log("Error fetching user name:", e);
            }
          }
        }));

        if (updated) setOtherUserNames(names);
        setChats(chatList);
        setLoading(false);
      }, error => {
        console.error("Messages fetch error:", error);
        setLoading(false);
      });

    return () => unsubscribe();
  }, [user]);

  const renderChatItem = ({ item }) => (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => navigation.navigate('Chat', { chatId: item.id, otherUserId: item.otherUserId })}
    >
      <Image
        source={{ uri: `https://ui-avatars.com/api/?name=${otherUserNames[item.otherUserId] || 'User'}` }}
        style={styles.avatar}
      />
      <View style={styles.chatInfo}>
        <Text style={styles.username}>{otherUserNames[item.otherUserId] || 'Loading...'}</Text>
        <Text style={styles.lastMessage} numberOfLines={1}>{item.lastMessage || 'Start a conversation'}</Text>
      </View>
      <Text style={styles.time}>
        {item.updatedAt && item.updatedAt.toDate
          ? item.updatedAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : ''}
      </Text>
    </TouchableOpacity>
  );

  if (loading) return <View style={styles.centered}><ActivityIndicator color={Colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-back" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ width: 28 }} />
      </View>
      <FlatList
        data={chats}
        keyExtractor={item => item.id}
        renderItem={renderChatItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No messages yet</Text>
          </View>
        }
      />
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
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 0.5,
    borderColor: '#f0f0f0'
  },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#f0f0f0' },
  chatInfo: { flex: 1, marginLeft: 15 },
  username: { fontSize: 16, fontWeight: '600', color: Colors.text },
  lastMessage: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  time: { fontSize: 12, color: Colors.textSecondary },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  emptyText: { fontSize: 16, color: Colors.textSecondary }
});

export default MessagesScreen;
