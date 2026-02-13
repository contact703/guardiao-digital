package com.guardiao.filho.data

import android.content.Context
import androidx.room.*

@Dao
interface NotificationDao {
    @Insert
    suspend fun insert(notification: CapturedNotification): Long
    
    @Query("SELECT * FROM captured_notifications WHERE synced = 0 ORDER BY receivedAt DESC LIMIT 100")
    suspend fun getUnsynced(): List<CapturedNotification>
    
    @Query("UPDATE captured_notifications SET synced = 1 WHERE id IN (:ids)")
    suspend fun markAsSynced(ids: List<Long>)
    
    @Query("DELETE FROM captured_notifications WHERE synced = 1 AND receivedAt < :beforeTimestamp")
    suspend fun deleteOldSynced(beforeTimestamp: Long)
    
    @Query("SELECT COUNT(*) FROM captured_notifications WHERE synced = 0")
    suspend fun getUnsyncedCount(): Int
}

@Dao
interface AppUsageDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(usage: AppUsageRecord)
    
    @Query("SELECT * FROM app_usage WHERE synced = 0")
    suspend fun getUnsynced(): List<AppUsageRecord>
    
    @Query("UPDATE app_usage SET synced = 1 WHERE id IN (:ids)")
    suspend fun markAsSynced(ids: List<Long>)
}

@Dao
interface LocationDao {
    @Insert
    suspend fun insert(location: LocationRecord): Long
    
    @Query("SELECT * FROM location_history WHERE synced = 0 ORDER BY recordedAt DESC LIMIT 50")
    suspend fun getUnsynced(): List<LocationRecord>
    
    @Query("UPDATE location_history SET synced = 1 WHERE id IN (:ids)")
    suspend fun markAsSynced(ids: List<Long>)
    
    @Query("SELECT * FROM location_history ORDER BY recordedAt DESC LIMIT 1")
    suspend fun getLastLocation(): LocationRecord?
}

@Database(
    entities = [CapturedNotification::class, AppUsageRecord::class, LocationRecord::class],
    version = 1,
    exportSchema = false
)
abstract class GuardiaoDatabase : RoomDatabase() {
    abstract fun notificationDao(): NotificationDao
    abstract fun appUsageDao(): AppUsageDao
    abstract fun locationDao(): LocationDao
    
    companion object {
        @Volatile
        private var INSTANCE: GuardiaoDatabase? = null
        
        fun getInstance(context: Context): GuardiaoDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    GuardiaoDatabase::class.java,
                    "guardiao_database"
                ).build()
                INSTANCE = instance
                instance
            }
        }
    }
}
