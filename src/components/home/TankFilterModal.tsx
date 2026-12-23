import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { tankFilterModalStyles as styles } from "./TankFilterModal.styles";

interface FilterTank {
  id: string;
  name: string;
}

interface TankFilterModalProps {
  visible: boolean;
  tanks: FilterTank[];
  pendingSelection: Set<string>;
  saving: boolean;
  onClose: () => void;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSave: () => void;
}

/** Bottom sheet that chooses which tanks appear on the home overview. */
export function TankFilterModal({
  visible,
  tanks,
  pendingSelection,
  saving,
  onClose,
  onToggle,
  onSelectAll,
  onDeselectAll,
  onSave,
}: TankFilterModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Show Tanks</Text>
          <Text style={styles.modalSubtitle}>
            Choose which tanks appear on your dashboard.
          </Text>

          <ScrollView style={styles.modalList}>
            {tanks.map((tank) => {
              const checked = pendingSelection.has(tank.id);
              return (
                <TouchableOpacity
                  key={tank.id}
                  style={styles.checkboxRow}
                  onPress={() => onToggle(tank.id)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[styles.checkbox, checked && styles.checkboxChecked]}
                  >
                    {checked && <Text style={styles.checkboxMark}>✓</Text>}
                  </View>
                  <Text style={styles.checkboxLabel} numberOfLines={1}>
                    {tank.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.selectAllRow}>
            <TouchableOpacity onPress={onSelectAll} style={styles.selectAllButton}>
              <Text style={styles.selectAllText}>Select all</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onDeselectAll}
              style={styles.selectAllButton}
            >
              <Text style={styles.selectAllText}>Deselect all</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={onClose}
              disabled={saving}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalSaveButton}
              onPress={onSave}
              disabled={saving}
            >
              <Text style={styles.modalSaveText}>
                {saving ? "Saving..." : "Save"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
