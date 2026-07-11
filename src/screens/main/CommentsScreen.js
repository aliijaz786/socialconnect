import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Image, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import { db, FieldValue } from '../../firebase/config';

const CommentsScreen = ({ route, navigation }) => {
  const { postId } = route.params;
  const { user } = useSelector((state) => state.auth);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);

  useEffect(() => {
    const unsubscribe = db.collection('posts').doc(postId).collection('comments')
      .orderBy('createdAt', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) return;
        const list = [];
        snapshot.forEach(doc => list.push({ ...doc.data(), id: doc.id }));
        setComments(list);
      }, error => {
        console.error("Comments fetch error:", error);
      });
    return () => unsubscribe();
  }, [postId]);

  const handlePostComment = async () => {
    if (!comment.trim()) return;
    try {
      const text = comment;
      setComment('');
      await db.collection('posts').doc(postId).collection('comments').add({
        text,
        userId: user.uid,
        userName: user.displayName || 'User',
        userImage: user.photoURL || '',
        createdAt: new Date(),
      });
      await db.collection('posts').doc(postId).update({
        commentsCount: FieldValue.increment(1)
      });
    } catch (e) { console.log(e); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Icon name="arrow-back" size={24} color="#000" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Comments</Text>
      </View>
      <FlatList
        data={comments}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Image source={{ uri: item.userImage || 'https://via.placeholder.com/150' }} style={styles.avatar} />
            <View style={styles.box}>
              <Text style={styles.user}>{item.userName}</Text>
              <Text style={styles.text}>{item.text}</Text>
            </View>
          </View>
        )}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.inputArea}>
          <TextInput style={styles.input} placeholder="Add a comment..." value={comment} onChangeText={setComment} />
          <TouchableOpacity onPress={handlePostComment}><Text style={styles.btn}>Post</Text></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', padding: 15, alignItems: 'center', borderBottomWidth: 0.5, borderColor: '#dbdbdb' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 20 },
  item: { flexDirection: 'row', padding: 15 },
  avatar: { width: 35, height: 35, borderRadius: 17.5, marginRight: 10 },
  box: { flex: 1, backgroundColor: '#f0f2f5', padding: 10, borderRadius: 12 },
  user: { fontWeight: 'bold', fontSize: 13 },
  text: { fontSize: 14, marginTop: 2 },
  inputArea: { flexDirection: 'row', padding: 10, alignItems: 'center', borderTopWidth: 0.5, borderColor: '#dbdbdb' },
  input: { flex: 1, height: 40, backgroundColor: '#f0f2f5', borderRadius: 20, paddingHorizontal: 15 },
  btn: { marginLeft: 10, color: '#0095f6', fontWeight: 'bold' }
});

export default CommentsScreen;
