package gtibd.addon.compat.drawers;

/** Per-slot extraction lock, mixed into Storage Drawers' standard drawer slots. */
public interface DrawerLockState {
    String TAG = "GSExtractLock";

    boolean gsLocked();

    void gsSetLocked(boolean locked);
}
