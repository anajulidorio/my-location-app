import { useState, useEffect } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Appbar,
  Button,
  List,
  PaperProvider,
  Switch,
  Text,
  MD3LightTheme as DefaultTheme,
} from "react-native-paper";
import myColors from "./assets/colors.json";
import myColorsDark from "./assets/colorsDark.json";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import openDB from './db';

export default function App() {
  const [isSwitchOn, setIsSwitchOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locations, setLocations] = useState(null);

  const [theme, setTheme] = useState({
    ...DefaultTheme,
    myOwnProperty: true,
    colors: myColors.colors,
  });

  async function loadDarkMode() {
    try {
      const valor = await AsyncStorage.getItem('@darkMode');
      if (valor !== null) {
        setIsSwitchOn(JSON.parse(valor));
      }
    } catch (e) {
      console.log('Erro ao carregar tema', e);
    }
  }

  async function onToggleSwitch() {
    try {
      const novoValor = !isSwitchOn;
      await AsyncStorage.setItem('@darkMode', JSON.stringify(novoValor));
      setIsSwitchOn(novoValor);
    } catch (e) {
      console.log('Erro ao salvar tema', e);
    }
  }

  async function getLocation() {
    setIsLoading(true);

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      alert('Permissão de localização negada!');
      setIsLoading(false);
      return;
    }

    const posicao = await Location.getCurrentPositionAsync({});
    const coords = {
      latitude: posicao.coords.latitude,
      longitude: posicao.coords.longitude,
    };

    db.withTransactionSync(() => {
      db.runSync(
        'INSERT INTO localizacoes (latitude, longitude) VALUES (?, ?)',
        [coords.latitude, coords.longitude]
      );
    });

    loadLocations();
    setIsLoading(false);
  }

  async function loadLocations() {
    setIsLoading(true);
    const rows = db.getAllSync('SELECT * FROM localizacoes ORDER BY id DESC', []);
    setLocations(rows);
    setIsLoading(false);
  }

  useEffect(() => {
    loadDarkMode();
    loadLocations();
  }, []);

  useEffect(() => {
    if (isSwitchOn) {
      setTheme({ ...theme, colors: myColorsDark.colors });
    } else {
      setTheme({ ...theme, colors: myColors.colors });
    }
  }, [isSwitchOn]);

  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        <Appbar.Content title="My Location BASE" />
      </Appbar.Header>
      <View style={{ backgroundColor: theme.colors.background }}>
        <View style={styles.containerDarkMode}>
          <Text>Dark Mode</Text>
          <Switch value={isSwitchOn} onValueChange={onToggleSwitch} />
        </View>
        <Button
          style={styles.containerButton}
          icon="map"
          mode="contained"
          loading={isLoading}
          onPress={() => getLocation()}
        >
          Capturar localização
        </Button>
        <FlatList
          style={styles.containerList}
          data={locations}
          renderItem={({ item }) => (
            <List.Item
              title={`Localização ${item.id}`}
              description={`Latitude: ${item.latitude} | Longitude: ${item.longitude}`}
            ></List.Item>
          )}
        ></FlatList>
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  containerDarkMode: {
    margin: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  containerButton: {
    margin: 10,
  },
  containerList: {
    margin: 10,
    height: "100%",
  },
});