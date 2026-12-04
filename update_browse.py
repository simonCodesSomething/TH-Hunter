#!/usr/bin/env python3
"""Apply the Browse affiliate UI change to the local TH Hunter project."""
from pathlib import Path
import re
import tempfile
import shutil

root = Path.cwd()
screen = root / 'src/screens/BrowseScreen.tsx'
styles = root / 'src/styles/collectionModalLayout.styles.ts'
component = root / 'src/components/AffiliateLinks.tsx'
if not all(p.is_file() for p in (screen, styles, component)):
    raise SystemExit('Run this script from TH-Hunter root, after installing AffiliateLinks.tsx.')
original = screen.read_text()
original_styles = styles.read_text()
if 'import AffiliateLinks ' in original or '<AffiliateLinks' in original:
    raise SystemExit('AffiliateLinks already appears in BrowseScreen.tsx. No files changed.')

def replace_once(value, old, new):
    if value.count(old) != 1:
        raise SystemExit(f'Expected exactly one matching block: {old[:100]!r}. No files changed.')
    return value.replace(old, new, 1)

out = replace_once(original, 'import { useCarData } from "../data/CarDataProvider";', 'import { useCarData } from "../data/CarDataProvider";\nimport AffiliateLinks from "../components/AffiliateLinks";')
out = replace_once(out, '{selectedCar && (\n            <View style={{ width: "100%" }}>', '''{selectedCar && (
            <ScrollView
              style={modalLayout.scrollBody}
              contentContainerStyle={modalLayout.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >''')
# Locate only the two adjacent photo actions, leaving all other actions untouched.
start = '                <Pressable style={[collectionStyles.detailPhotoButton,\n                    modalLayout.fullWidthButton, browseGridStyles.actionButton]}'
end = '                {selectedCarIsFound && (\n                  <Pressable style={[gridStyles.detailRemoveButton,'
if out.count(start) != 1 or out.count(end) != 1:
    raise SystemExit('Photo actions do not match the reviewed Browse screen. No files changed.')
a, b = out.index(start), out.index(end)
if a >= b or 'handlePickPhoto(selectedCar.id)' not in out[a:b] or 'handleRemovePhoto(selectedCar.id)' not in out[a:b]:
    raise SystemExit('Photo action verification failed. No files changed.')
photo = '''                <View style={modalLayout.photoActionsRow}>
                  <Pressable
                    style={[
                      collectionStyles.detailPhotoButton,
                      browseGridStyles.actionButton,
                      modalLayout.halfWidthButton,
                    ]}
                    onPress={() => void handlePickPhoto(selectedCar.id)}
                    accessibilityRole="button"
                  >
                    <Text style={collectionStyles.detailPhotoButtonText}>
                      {collectionPhotos[selectedCar.id] ? "CHANGE PHOTO" : "ADD PHOTO"}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      browseGridStyles.removePhotoButton,
                      modalLayout.halfWidthButton,
                      !collectionPhotos[selectedCar.id] && browseGridStyles.disabledRemovePhoto,
                    ]}
                    disabled={!Boolean(collectionPhotos[selectedCar.id])}
                    onPress={() =>
                      Alert.alert(
                        "Remove personal photo?",
                        "The catalog loose photo or case placeholder will be displayed.",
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
                  >
                    <Text
                      style={[
                        browseGridStyles.removePhotoText,
                        !collectionPhotos[selectedCar.id] && browseGridStyles.disabledRemovePhotoText,
                      ]}
                    >
                      REMOVE PHOTO
                    </Text>
                  </Pressable>
                </View>
'''
out = out[:a] + photo + out[b:]
out = replace_once(out, '''              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>''', '''              </View>
              <AffiliateLinks car={selectedCar} source="browse" />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>''')
new_styles = original_styles
if 'photoActionsRow:' not in original_styles:
    new_styles = replace_once(original_styles, '  fullWidthActions: {', '''  scrollBody: {
    width: "100%",
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    width: "100%",
  },
  photoActionsRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  halfWidthButton: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    width: undefined,
    paddingHorizontal: 4,
  },
  fullWidthActions: {''')
elif not all(re.search(r'\b'+k+r'\s*:', original_styles) for k in ('scrollBody','scrollContent','halfWidthButton')):
    raise SystemExit('Shared modal styles are only partially present. No files changed.')
backup = Path(tempfile.mkdtemp(prefix='th-hunter-browse-backup-'))
shutil.copy2(screen, backup / screen.name)
shutil.copy2(styles, backup / styles.name)
screen.write_text(out)
styles.write_text(new_styles)
print('Updated src/screens/BrowseScreen.tsx and src/styles/collectionModalLayout.styles.ts')
print(f'Original files backed up at: {backup}')
print('Next: npx tsc --noEmit, then reload the app and test the Browse modal.')
