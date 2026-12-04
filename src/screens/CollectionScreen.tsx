import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { maybeRequestAppReview } from "../services/appReview";
import {
  getCollectionPhotos,
  getFoundIds,
  saveCollectionPhoto,
  toggleFoundId,
} from "../utils/storage";
import { styles } from "../styles/collection.styles";

import { styles as browseFilterStyles } from "../styles/browse.styles";
import { gridStyles } from "../styles/collectionGrid.styles";
import { quantityStyles } from "../styles/collectionQuantity.styles";
import { modalLayout } from "../styles/collectionModalLayout.styles";
import { getCarQuantities, saveCarQuantity } from "../utils/carQuantities";
import { useCarData } from "../data/CarDataProvider";
import AffiliateLinks from "../components/AffiliateLinks";
import type { Car, CarType } from "../types";
type FilterType = "ALL" | CarType;
const TYPE_META: Record<
  CarType,
  {
    title: string;
    color: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
  }
> = {
  TH: {
    title: "TREASURE HUNTS",
    color: "#FBBF24",
    icon: "fire",
  },
  STH: {
    title: "SUPER TREASURE HUNTS",
    color: "#EF4444",
    icon: "fire",
  },
};
// Collection shows loose catalog images; personal photos always take priority.
const CAR_IMAGE_BASE = "https://lcqurdjjxsxuwdaevchw.supabase.co/storage/v1/object/public/car-images/";

type CarWithLoose = Car & { imageLoose?: string | null; image_loose?: string | null };

function isPlaceholderImage(value: string): boolean {
  return /(?:^|\/)placeholder-[a-q]\.webp(?:[?#].*)?$/i.test(value);
}

function getPhoto(car: Car, photos: Record<string, string>) {
  const personal = photos[car.id]?.trim();
  if (personal) return { uri: personal, isPlaceholder: false };

  const record = car as CarWithLoose;
  const loose = (record.imageLoose ?? record.image_loose ?? "").trim();
  const key = car.imageKey?.trim() ?? "";
  // Prefer a real loose photo, never substitute a packaged car photo.
  if (/^https?:\/\//i.test(loose) && !isPlaceholderImage(loose)) {
    return { uri: loose, isPlaceholder: false };
  }
  for (const candidate of [loose, key]) {
    if (!isPlaceholderImage(candidate)) continue;
    if (/^https?:\/\//i.test(candidate)) {
      return { uri: candidate, isPlaceholder: true };
    }
    if (/^placeholders\/placeholder-[a-q]\.webp$/i.test(candidate)) {
      return { uri: CAR_IMAGE_BASE + candidate, isPlaceholder: true };
    }
  }
  return { uri: undefined, isPlaceholder: false };
}

function CollectionCarImage({ car, photos, detail = false }: {
  car: Car;
  photos: Record<string, string>;
  detail?: boolean;
}) {
  const { uri, isPlaceholder } = getPhoto(car, photos);
  const [failedUri, setFailedUri] = useState<string | undefined>();
  useEffect(() => setFailedUri(undefined), [uri]);
  const accent = TYPE_META[car.type].color;
  const backgroundColor = car.type === "TH" ? "#282313" : "#2B1717";
  const showPhoto = !!uri && failedUri !== uri;

  if (showPhoto && uri) {
    const image = (
      <Image
        source={{ uri }}
        style={[
          detail ? styles.detailImage : gridStyles.image,
          isPlaceholder && { tintColor: accent, backgroundColor: "transparent" },
        ]}
        resizeMode="contain"
        onError={() => setFailedUri(uri)}
      />
    );
    if (detail) {
      return (
        <View style={[
          styles.detailPhotoFrame,
          modalLayout.photoFrame,
          isPlaceholder && { backgroundColor },
        ]}>
          {image}
        </View>
      );
    }
    return isPlaceholder ? (
      <View style={[gridStyles.placeholder, { backgroundColor }]}>{image}</View>
    ) : image;
  }

  if (detail) {
    return (
      <View style={[styles.detailImagePlaceholder, modalLayout.photoFrame, { backgroundColor }]}>
        <Text style={[gridStyles.placeholderLabel, { color: accent }]}>CASE</Text>
        <Text style={[gridStyles.placeholderLetter, { color: accent }]}>
          {String(car.caseLetter ?? "?").toUpperCase()}
        </Text>
      </View>
    );
  }
  return (
    <View style={[gridStyles.placeholder, { backgroundColor }]}>
      <Text style={[gridStyles.placeholderLabel, { color: accent }]}>CASE</Text>
      <Text style={[gridStyles.placeholderLetter, { color: accent }]}>
        {String(car.caseLetter ?? "?").toUpperCase()}
      </Text>
    </View>
  );
}

interface CollectionCardProps {
  car: Car;
  collectionPhotos: Record<string, string>;
  quantity: number;
  showDelete: boolean;
  onRemove: (id: string) => void;
  onSelect: (car: Car) => void;
}
function CollectionCard({
  car,
  collectionPhotos,
  quantity,
  showDelete,
  onRemove,
  onSelect,
}: CollectionCardProps) {
  const accent = TYPE_META[car.type].color;
  const caseLetter = String(car.caseLetter ?? "?").toUpperCase();
  return (
    <Pressable
      style={({ pressed }) => [
        gridStyles.card,
        { borderColor: accent, borderWidth: 2 },
        pressed && gridStyles.cardPressed,
      ]}
      onPress={() => onSelect(car)}
      accessibilityRole="button"
      accessibilityLabel={`${car.name}, ${car.type}, case ${caseLetter}, open details`}
    >
      <View style={gridStyles.imageWrap}>
        <CollectionCarImage car={car} photos={collectionPhotos} />
        {quantity > 1 && (
          <View style={quantityStyles.cardQuantityBadge}>
            <Text style={quantityStyles.cardQuantityText}>×{quantity}</Text>
          </View>
        )}
        {showDelete && (
          <Pressable
            style={gridStyles.deleteButton}
            onPress={(event) => {
              event.stopPropagation();
              onRemove(car.id);
            }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${car.name} from collection`}
          >
            <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
          </Pressable>
        )}
      </View>
      <View style={gridStyles.cardBody}>
        <Text style={gridStyles.carName} numberOfLines={2}>
          {car.name}
        </Text>
        <Text style={gridStyles.carSeries} numberOfLines={1}>
          {car.series}
        </Text>
        <View style={gridStyles.cardFooter}>
          <Text style={[gridStyles.typeLabel, { color: accent }]}>
            CASE {caseLetter} - {car.type}
          </Text>
          <Text style={gridStyles.yearLabel}>{car.year}</Text>
        </View>
      </View>
    </Pressable>
  );
}
interface CollectionScreenProps {
  onProgressPress: () => void;
  /** Pass false when Collection stays mounted behind another custom tab. */
  isActive?: boolean;
  //onProgressPress={()=>setActiveTab("collection")};
}
export default function CollectionScreen({
  onProgressPress,
  isActive = true,
}: CollectionScreenProps) {
  const { cars: typedCarData } = useCarData();
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] =
    useState<FilterType>("ALL");
  const [selectedYear, setSelectedYear] =
    useState<number | null>(null);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [collectionPhotos, setCollectionPhotos] = useState<Record<string, string>>({});
  const [carQuantities, setCarQuantities] = useState<Record<string, number>>({});
  const [savingQuantity, setSavingQuantity] = useState(false);
  // Keep the photo frame and the quantity controls aligned on all screen widths.
  const quantityLock = useRef(false);
  // Only request a review when this screen is actually visible and
  // there are no open dialogs or collection-editing interactions.
  useEffect(() => {
    if (!isActive || selectedCar || yearDropdownOpen || isEditing || savingQuantity) {
      return;
    }
    const timeout = setTimeout(() => {
      void maybeRequestAppReview();
    }, 1000);
    return () => clearTimeout(timeout);
  }, [isActive, selectedCar, yearDropdownOpen, isEditing, savingQuantity]);
  useEffect(() => {
    void getFoundIds().then(setFoundIds);
    void getCollectionPhotos().then(setCollectionPhotos);
    void getCarQuantities().then(setCarQuantities);
  }, []);
  const handlePickPhoto = useCallback(async (carId: string) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (result.canceled) {
      return;
    }
    const next = await saveCollectionPhoto(carId, result.assets[0].uri);
    setCollectionPhotos(next);
  }, []);
  // Clear the locally saved photo override. An empty URI is treated as absent by
  // getPhoto(), so the correct Supabase image (or placeholder) appears again.
  const handleRemovePhoto = useCallback(async (carId: string) => {
    try {
      const next = await saveCollectionPhoto(carId, "");
      setCollectionPhotos(next);
    } catch (error) {
      console.error("[Collection] Unable to remove personal photo:", error);
      Alert.alert("Unable to remove photo", "Please try again.");
    }
  }, []);
  // Quantities are stored locally, separately from the catalog and found-ID list.
  // A found car without a stored quantity represents one copy (migration-safe).
  const quantityOf = useCallback(
    (id: string) => foundIds.includes(id) ? Math.max(1, carQuantities[id] ?? 1) : 0,
    [foundIds, carQuantities]
  );
  const removeCar = useCallback(async (id: string) => {
    if (quantityLock.current) return;
    quantityLock.current = true;
    setSavingQuantity(true);
    try {
      // Only toggle if this car is still collected, avoiding accidental re-adds.
      if (foundIds.includes(id)) {
        const nextIds = await toggleFoundId(id);
        setFoundIds(nextIds);
      }
      const next = await saveCarQuantity(id, 0);
      setCarQuantities(next);
      setSelectedCar(null);
    } catch (error) {
      console.error("[Collection] Unable to remove car:", error);
      Alert.alert("Unable to update", "Please try again.");
    } finally {
      quantityLock.current = false;
      setSavingQuantity(false);
    }
  }, [foundIds]);
  const handleRemoveFromCollection = useCallback(
    (car: Car) => {
      Alert.alert(
        "Remove from Collection?",
        `Remove all copies of ${car.name} from your collection?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Remove All", style: "destructive", onPress: () => void removeCar(car.id) },
        ]
      );
    },
    [removeCar]
  );
  const changeQuantity = useCallback(async (car: Car, difference: number) => {
    if (quantityLock.current) return;
    const current = quantityOf(car.id);
    const nextQuantity = current + difference;
    if (nextQuantity <= 0) {
      handleRemoveFromCollection(car);
      return;
    }
    quantityLock.current = true;
    setSavingQuantity(true);
    try {
      const next = await saveCarQuantity(car.id, nextQuantity);
      setCarQuantities(next);
    } catch (error) {
      console.error("[Collection] Unable to save quantity:", error);
      Alert.alert("Unable to update quantity", "Please try again.");
    } finally {
      quantityLock.current = false;
      setSavingQuantity(false);
    }
  }, [quantityOf, handleRemoveFromCollection]);
  const collectedCars = useMemo(() => {
    return typedCarData.filter((car) =>
      foundIds.includes(car.id)
    );
  }, [typedCarData, foundIds]);
  const filteredCars = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return collectedCars.filter((car) => {
      if (
        filterType !== "ALL" &&
        car.type !== filterType
      ) {
        return false;
      }
      if (
        selectedYear !== null &&
        car.year !== selectedYear
      ) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return [
        car.name,
        car.series,
        car.type,
        car.caseLetter,
        String(car.year),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [
    collectedCars,
    filterType,
    query,
    selectedYear,
  ]);
  const years = useMemo(() => {
    return [
      ...new Set(
        collectedCars.map((car) => car.year)
      ),
    ].sort((a, b) => b - a);
  }, [collectedCars]);
  const thCount = useMemo(
    () =>
      collectedCars.filter(
        (car) => car.type === "TH"
      ).length,
    [collectedCars]
  );
  const sthCount = useMemo(
    () =>
      collectedCars.filter(
        (car) => car.type === "STH"
      ).length,
    [collectedCars]
  );
  const totalCount = collectedCars.length; // unique models, used for collection progress
  const totalCopies = collectedCars.reduce((sum, car) => sum + quantityOf(car.id), 0);
  const hasActiveFilters =
    query.length > 0 ||
    filterType !== "ALL" ||
    selectedYear !== null;
  const handleYearSelect = useCallback((year: number | null) => {

    setSelectedYear(year);

    setYearDropdownOpen(false);

  }, []);
  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TH HUNTER</Text>
          <Text style={styles.title}>
            TREASURE BOX
          </Text>
          <Text style={styles.subtitle}>
            Everything you've collected
          </Text>
        </View>
        <View style={styles.headerCount}>
          <Text style={styles.headerCountValue}>
            {totalCount}
          </Text>
          <Text style={styles.headerCountLabel}>
            ITEMS
          </Text>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          styles.content
        }
        keyboardShouldPersistTaps="handled"
      >
        {/* SUMMARY */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryMain}>
            <View style={styles.summaryIcon}>
              <Ionicons
                name="cube-outline"
                size={30}
                color="#FBBF24"
              />
            </View>
            <View>
              <Text style={styles.summaryTitle}>
                My Collection
              </Text>
              <Text style={styles.summarySubtitle}>
                {totalCount} models · {totalCopies} total cars
              </Text>
            </View>
          </View>
          <View style={styles.summaryStats}>
            <View style={styles.summaryStat}>
              <Text
                style={[
                  styles.summaryStatValue,
                  {
                    color:
                      TYPE_META.TH.color,
                  },
                ]}
              >
                {thCount}
              </Text>
              <Text style={styles.summaryStatLabel}>
                TH
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text
                style={[
                  styles.summaryStatValue,
                  {
                    color:
                      TYPE_META.STH.color,
                  },
                ]}
              >
                {sthCount}
              </Text>
              <Text style={styles.summaryStatLabel}>
                STH
              </Text>
            </View>
          </View>
          <Pressable

            style={styles.summaryProgressRow}

            onPress={onProgressPress}

            accessibilityRole="button"

            accessibilityLabel="Open collection progress"

          >
            <View style={styles.summaryProgressIcon}>
              <Ionicons
                name="stats-chart"
                size={18}
                color="#111111"
              />
            </View>
            <View style={styles.summaryProgressInfo}>
              <Text style={styles.summaryProgressTitle}>
                Collection Progress
              </Text>
              <Text style={styles.summaryProgressSubtitle}>
                View your collection statistics and milestones
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={22}
              color="#77777C"
            />
          </Pressable>
        </View>
        {/* SEARCH */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={22}
              color="#8E8E93"
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search your collection..."
              placeholderTextColor="#77777C"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery("")}
                hitSlop={10}
              >
                <Ionicons
                  name="close-circle"
                  size={20}
                  color="#77777C"
                />
              </Pressable>
            )}
          </View>

        </View>
      {/* Filters use the same controls and spacing as Browse. */}

      <View style={browseFilterStyles.yearDropdownHeader}>

        <View style={browseFilterStyles.yearHeader}>

          <View style={browseFilterStyles.yearDropdownContainer}>

            <Pressable

              style={browseFilterStyles.yearDropdownTrigger}

              onPress={() => setYearDropdownOpen((open) => !open)}

              accessibilityRole="button"

              accessibilityLabel={`Select year, currently ${selectedYear ?? "All Years"}`}

              accessibilityState={{ expanded: yearDropdownOpen }}

            >

              <Text style={browseFilterStyles.yearDropdownText}>

                {selectedYear === null ? "ALL YEARS" : `YEAR ${selectedYear}`}

              </Text>

              <Ionicons name="chevron-down" size={18} color="#FFFFFF" />

            </Pressable>

            {yearDropdownOpen && (

              <ScrollView

                style={browseFilterStyles.yearDropdownMenu}

                nestedScrollEnabled

                showsVerticalScrollIndicator={false}

                keyboardShouldPersistTaps="handled"

              >

                <Pressable

                  style={[

                    browseFilterStyles.yearDropdownOption,

                    selectedYear === null && browseFilterStyles.yearDropdownOptionActive,

                  ]}

                  onPress={() => handleYearSelect(null)}

                  accessibilityRole="button"

                  accessibilityState={{ selected: selectedYear === null }}

                >

                  <Text style={[

                    browseFilterStyles.yearDropdownOptionText,

                    selectedYear === null && browseFilterStyles.yearDropdownOptionTextActive,

                  ]}>All Years</Text>

                  {selectedYear === null && (

                    <Ionicons name="checkmark" size={17} color="#FBBF24" />

                  )}

                </Pressable>

                {years.map((year) => (

                  <Pressable

                    key={year}

                    style={[

                      browseFilterStyles.yearDropdownOption,

                      year === selectedYear && browseFilterStyles.yearDropdownOptionActive,

                    ]}

                    onPress={() => handleYearSelect(year)}

                    accessibilityRole="button"

                    accessibilityState={{ selected: year === selectedYear }}

                  >

                    <Text style={[

                      browseFilterStyles.yearDropdownOptionText,

                      year === selectedYear && browseFilterStyles.yearDropdownOptionTextActive,

                    ]}>{year}</Text>

                    {year === selectedYear && (

                      <Ionicons name="checkmark" size={17} color="#FBBF24" />

                    )}

                  </Pressable>

                ))}

              </ScrollView>

            )}

          </View>

        </View>

        <View style={browseFilterStyles.typePillRow}>

          {(["ALL", "STH", "TH"] as FilterType[]).map((type) => {

            const active = filterType === type;

            return (

              <Pressable

                key={type}

                style={[

                  browseFilterStyles.typePill,

                  active && browseFilterStyles.typePillActive,

                  active && type === "STH" && browseFilterStyles.typePillActiveSTH,

                ]}

                onPress={() => setFilterType(type)}

                accessibilityRole="button"

                accessibilityState={{ selected: active }}

                accessibilityLabel={type === "ALL" ? "All cars" : type === "STH" ? "Super Treasure Hunts" : "Treasure Hunts"}

              >

                <Text style={[

                  browseFilterStyles.typePillText,

                  type === "STH" && browseFilterStyles.typePillTextSTH,

                  type === "TH" && browseFilterStyles.typePillTextTH,

                  active && browseFilterStyles.typePillTextActive,

                ]}>{type}</Text>

              </Pressable>

            );

          })}

        </View>

      </View>
{/* RESULT HEADER */}
        {totalCount > 0 && (
          <View style={styles.resultHeader}>
            <Text style={styles.resultTitle}>
              {filteredCars.length}{" "}
              {filteredCars.length === 1
                ? "CAR"
                : "CARS"}
            </Text>
            {hasActiveFilters && (
              <Pressable
                onPress={() => {
                  setQuery("");
                  setFilterType("ALL");
                  setSelectedYear(null);
                }}
              >
                <Text style={styles.clearText}>
                  Clear Filters
                </Text>
              </Pressable>
            )}
          </View>
        )}
        {/* EMPTY COLLECTION */}
        {totalCount === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="cube-outline"
                size={42}
                color="#FBBF24"
              />
            </View>
            <Text style={styles.emptyTitle}>
              Your Collection Is Empty
            </Text>
            <Text style={styles.emptyText}>
              Cars you mark as collected in
              Browse and Hunt will appear here.
            </Text>
          </View>
        )}
        {/* NO FILTER RESULTS */}
        {totalCount > 0 &&
          filteredCars.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons
                name="search-outline"
                size={48}
                color="#77777C"
              />
              <Text style={styles.emptyTitle}>
                Nothing Found
              </Text>
              <Text style={styles.emptyText}>
                No cars in your collection match
                your current filters.
              </Text>
            </View>
          )}
        {/* COLLECTION LIST */}
        {filteredCars.length > 0 && (
          <View style={gridStyles.grid}>
            {filteredCars.map((car) => (
              <CollectionCard
                key={car.id}
                car={car}
                collectionPhotos={collectionPhotos}
                quantity={quantityOf(car.id)}
                showDelete={isEditing}
                onRemove={(id) => {
                  const car = typedCarData.find((item) => item.id === id);
                  if (car) handleRemoveFromCollection(car);
                }}
                onSelect={setSelectedCar}
              />
            ))}
          </View>
        )}
        {totalCount > 0 && filteredCars.length > 0 && (
          <Pressable
            style={styles.editButton}
            onPress={() => setIsEditing((editing) => !editing)}
            accessibilityRole="button"
            accessibilityLabel={isEditing ? "Done editing collection" : "Edit collection"}
          >
            <Text style={styles.editButtonText}>
              {isEditing ? "DONE" : "EDIT"}
            </Text>
          </Pressable>
        )}
        {/* FOOTER */}
      </ScrollView>
      <Modal
        visible={selectedCar !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCar(null)}
      >
        <SafeAreaProvider>
          <SafeAreaView style={styles.detailModalBackdrop} edges={["top", "bottom"]}>
          <View
            style={[
              styles.detailModal,
              // Content-sized modal with scrolling when needed.
              {
                height: undefined,
                minHeight: 0,
                maxHeight: "90%",
                paddingBottom: 16,
              },
            ]}
          >
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>CAR DETAILS</Text>
              <Pressable onPress={() => setSelectedCar(null)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
            {selectedCar && (
              <>
                <ScrollView
                  style={modalLayout.scrollBody}
                  contentContainerStyle={modalLayout.scrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                >
                  {/* Photo and details side by side. Original component styles retained. */}
                  <View style={modalLayout.mainRow}>
                    <View style={[styles.detailImageWrap, modalLayout.imageColumn]}>
                      <CollectionCarImage car={selectedCar} photos={collectionPhotos} detail />
                    </View>
                    <View style={modalLayout.infoColumn}>
                      <View style={[styles.detailMetaRow, modalLayout.metaRow]}>
                        <View
                          style={[
                            styles.detailTypeBadge,
                            { backgroundColor: TYPE_META[selectedCar.type].color },
                          ]}
                        >
                          <Text style={styles.detailTypeBadgeText}>{selectedCar.type}</Text>
                        </View>
                        <Text style={styles.detailYear}>{selectedCar.year}</Text>
                      </View>
                      <View style={modalLayout.nameBlock}>
                        <Text
                          style={[styles.detailSeries, modalLayout.seriesEyebrow]}
                          numberOfLines={2}
                        >
                          {selectedCar.series.toUpperCase()}
                        </Text>
                        <Text
                          style={modalLayout.carName}
                          numberOfLines={3}
                        >
                          {selectedCar.name}
                        </Text>
                      </View>
                      <View style={modalLayout.sectionDivider} />
                      <View style={[styles.detailGrid, modalLayout.detailsGrid]}>
                        <View style={[styles.detailStat, modalLayout.detailStat]}>
                          <Text style={[styles.detailStatLabel, modalLayout.statLabel]}>CASE</Text>
                          <Text style={[styles.detailStatValue, modalLayout.statValue]}>
                            {selectedCar.caseLetter}
                          </Text>
                        </View>
                        <View style={[styles.detailStat, modalLayout.detailStat]}>
                          <Text style={[styles.detailStatLabel, modalLayout.statLabel]}>STATUS</Text>
                          <Text style={[styles.detailStatValue, modalLayout.statusValue]}>Collected</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  {/* Full-width quantity controls, centered below the photo and details. */}
                  <View style={modalLayout.sectionDivider} />
                  <View style={[quantityStyles.container, modalLayout.quantityContainer]}>
                    <View style={[quantityStyles.headingRow, modalLayout.quantityRow]}>
                      <View style={[quantityStyles.controls, modalLayout.quantityControls]}>
                        <Pressable
                          style={[
                            quantityStyles.adjustButton,
                            savingQuantity && quantityStyles.disabled,
                          ]}
                          disabled={savingQuantity}
                          onPress={() => void changeQuantity(selectedCar, -1)}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove one ${selectedCar.name}`}
                        >
                          <Ionicons name="remove" size={21} color="#FFFFFF" />
                        </Pressable>
                        <Text
                          style={quantityStyles.quantityValue}
                          accessibilityLabel={`${quantityOf(selectedCar.id)} owned`}
                        >
                          {quantityOf(selectedCar.id)}
                        </Text>
                        <Pressable
                          style={[
                            quantityStyles.adjustButton,
                            quantityStyles.addButton,
                            savingQuantity && quantityStyles.disabled,
                          ]}
                          disabled={savingQuantity}
                          onPress={() => void changeQuantity(selectedCar, 1)}
                          accessibilityRole="button"
                          accessibilityLabel={`Add one ${selectedCar.name}`}
                        >
                          <Ionicons name="add" size={21} color="#111111" />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </ScrollView>
                <AffiliateLinks car={selectedCar} source="collection" />
                <ScrollView
                  style={modalLayout.scrollBody}
                  contentContainerStyle={modalLayout.scrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                >
                  {/* Compact photo actions and full-width collection removal. */}
                  <View style={[styles.detailActions, modalLayout.fullWidthActions, { marginTop: 8, gap: 8, marginBottom: 0 }]}>
                    <View style={modalLayout.photoActionsRow}>
                      <Pressable
                        style={[styles.detailPhotoButton, modalLayout.halfWidthButton, { height: 46, minHeight: 46, borderRadius: 10, marginTop: 0, marginBottom: 0, paddingVertical: 0, justifyContent: "center", alignItems: "center" }]}
                        onPress={() => void handlePickPhoto(selectedCar.id)}
                        accessibilityRole="button"
                      >
                        <Text style={styles.detailPhotoButtonText}>
                          {collectionPhotos[selectedCar.id] ? "CHANGE PHOTO" : "ADD PHOTO"}
                        </Text>
                      </Pressable>
                      <Pressable
                        style={[
                          modalLayout.halfWidthButton,
                          {
                            height: 46,
                            minHeight: 46,
                            borderRadius: 10,
                            marginTop: 0,
                            marginBottom: 0,
                            paddingVertical: 0,
                            borderWidth: 1,
                            borderColor: collectionPhotos[selectedCar.id] ? "#56565B" : "#343438",
                            backgroundColor: collectionPhotos[selectedCar.id] ? "transparent" : "#262629",
                            alignItems: "center",
                            justifyContent: "center",
                            flexDirection: "row",
                            gap: 8,
                            opacity: collectionPhotos[selectedCar.id] ? 1 : 0.55,
                          },
                        ]}
                        disabled={!Boolean(collectionPhotos[selectedCar.id])}
                        onPress={() =>
                          Alert.alert(
                            "Remove personal photo?",
                            "The original catalog image or case placeholder will be shown instead.",
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Remove Photo",
                                onPress: () => void handleRemovePhoto(selectedCar.id),
                              },
                            ]
                          )
                        }
                        accessibilityRole="button"
                        accessibilityState={{ disabled: !Boolean(collectionPhotos[selectedCar.id]) }}
                        accessibilityLabel={`Remove personal photo for ${selectedCar.name}`}
                      >
                        <Text style={{ color: collectionPhotos[selectedCar.id] ? "#FFFFFF" : "#88888C", fontWeight: "700", fontSize: 13 }}>
                          REMOVE PHOTO
                        </Text>
                      </Pressable>
                    </View>
                    <Pressable
                      style={[gridStyles.detailRemoveButton, modalLayout.fullWidthButton, { height: 46, minHeight: 46, borderRadius: 10, marginTop: 0, marginBottom: 0, paddingVertical: 0 }]}
                      onPress={() => handleRemoveFromCollection(selectedCar)}
                    >
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                      <Text style={gridStyles.detailRemoveText}>
                        REMOVE FROM COLLECTION
                      </Text>
                    </Pressable>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}
