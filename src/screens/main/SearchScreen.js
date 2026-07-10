import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { db } from '../../firebase/config';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const SearchScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (text) => {
    setQuery(text);
    if (text.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      // Basic search: Find users whose fullName starts with the query
      // Note: Firestore doesn't support full-text search out of the box,
      // this is a simple prefix search.
      const snapshot = await db.collection('users')
        .where('fullName', '>=', text)
        .where('fullName', '<=', text + '\uf8ff')
        .limit(20)
        .get();

      const userList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setResults(userList);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const renderUser = ({ item }) => (
    <TouchableOpacity
      style={styles.userItem}
      onPress={() => navigation.navigate('Profile', { screen: 'ProfileMain', params: { userId: item.id } })}
    >
      <Image
        source={{ uri: item.profilePic || 'https://ui-avatars.com/api/?background=random&name=' + item.fullName }}
        style={styles.avatar}
      />
      <View style={styles.userInfo}>
        <Text style={styles.username}>{item.fullName}</Text>
        <Text style={styles.bio} numberOfLines={1}>{item.bio || 'Social Connect User'}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchBar}>
          <Icon name="search-outline" size={20} color={Colors.textSecondary} />
          <TextInput
            style={styles.input}
            placeholder="Search users..."
            value={query}
            onChangeText={handleSearch}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Icon name="close-circle" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} color={Colors.primary} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          renderItem={renderUser}
          ListEmptyComponent={
            query.length >= 2 ? (
              <Text style={styles.emptyText}>No users found</Text>
            ) : (
              <View style={styles.welcomeContainer}>
                <Icon name="search" size={80} color={Colors.border} />
                <Text style={styles.welcomeText}>Search for your friends</Text>
              </View>
            )
          }
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingTop: 50,
    paddingHorizontal: 15,
    paddingBottom: 15,
    borderBottomWidth: 0.5,
    borderColor: '#efefef'
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: Colors.text
  },
  list: { paddingVertical: 10 },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10
  },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#f0f0f0' },
  userInfo: { marginLeft: 15, flex: 1 },
  username: { fontSize: 16, fontWeight: '600', color: Colors.text },
  bio: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  emptyText: { textAlign: 'center', marginTop: 20, color: Colors.textSecondary },
  welcomeContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  welcomeText: { fontSize: 18, color: Colors.textSecondary, marginTop: 10 }
});

export default SearchScreen;
