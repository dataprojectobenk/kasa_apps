/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19-11.8.8-MariaDB, for Linux (x86_64)
--
-- Host: localhost    Database: kantin_mafatih
-- ------------------------------------------------------
-- Server version	11.8.8-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` bigint(20) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` bigint(20) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `detail_pembelians`
--

DROP TABLE IF EXISTS `detail_pembelians`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `detail_pembelians` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pembelian_id` int(11) DEFAULT NULL,
  `produk_id` int(11) DEFAULT NULL,
  `harga_beli` decimal(12,2) DEFAULT NULL,
  `jumlah` int(11) DEFAULT NULL,
  `subtotal` decimal(12,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `detail_pembelians`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `detail_pembelians` WRITE;
/*!40000 ALTER TABLE `detail_pembelians` DISABLE KEYS */;
INSERT INTO `detail_pembelians` VALUES
(1,1,8,5500.00,10,55000.00,'2026-08-05 04:56:40','2026-08-05 04:56:40');
/*!40000 ALTER TABLE `detail_pembelians` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `detail_transaksis`
--

DROP TABLE IF EXISTS `detail_transaksis`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `detail_transaksis` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `transaksi_id` int(11) DEFAULT NULL,
  `produk_id` int(11) DEFAULT NULL,
  `harga_beli` decimal(8,2) DEFAULT NULL,
  `harga_jual` decimal(8,2) DEFAULT NULL,
  `jumlah` tinyint(4) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `detail_transaksis`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `detail_transaksis` WRITE;
/*!40000 ALTER TABLE `detail_transaksis` DISABLE KEYS */;
INSERT INTO `detail_transaksis` VALUES
(1,1,8,5500.00,7000.00,1,'2026-08-05 04:55:46','2026-08-05 04:55:46'),
(2,2,14,4500.00,6000.00,1,'2026-08-05 04:56:03','2026-08-05 04:56:03'),
(3,3,7,7000.00,8500.00,1,'2026-08-05 04:56:25','2026-08-05 04:56:25');
/*!40000 ALTER TABLE `detail_transaksis` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) NOT NULL,
  `connection` varchar(255) NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`),
  KEY `failed_jobs_connection_queue_failed_at_index` (`connection`,`queue`,`failed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` smallint(5) unsigned NOT NULL,
  `reserved_at` int(10) unsigned DEFAULT NULL,
  `available_at` int(10) unsigned NOT NULL,
  `created_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES
(1,'0001_01_01_000000_create_users_table',1),
(2,'0001_01_01_000001_create_cache_table',1),
(3,'0001_01_01_000002_create_jobs_table',1),
(4,'2026_07_20_144413_create_personal_access_tokens_table',1),
(5,'2026_07_20_150938_create_santris_table',1),
(6,'2026_07_20_151004_create_transaksis_table',1),
(7,'2026_07_20_151025_create_detail_transaksis_table',1),
(8,'2026_07_20_151036_create_pembelians_table',1),
(9,'2026_07_20_151046_create_detail_pembelians_table',1),
(10,'2026_07_20_151052_create_produks_table',1),
(11,'2026_07_20_151104_create_topup_histories_table',1),
(12,'2026_07_31_010921_add_saldo_akhir_to_transactions_tables',1),
(13,'2026_08_01_055441_add_tingkat_kelas_ke_tabel_santris',1),
(14,'2026_08_02_071014_add_insidental_columns_to_transaksis_table',1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `pembelians`
--

DROP TABLE IF EXISTS `pembelians`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `pembelians` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `kode_trx` varchar(255) NOT NULL,
  `tanggal` datetime DEFAULT NULL,
  `total` decimal(12,2) DEFAULT NULL,
  `pengguna_id` int(11) DEFAULT NULL,
  `status` enum('completed','cancel') NOT NULL DEFAULT 'completed',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pembelians_kode_trx_unique` (`kode_trx`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pembelians`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `pembelians` WRITE;
/*!40000 ALTER TABLE `pembelians` DISABLE KEYS */;
INSERT INTO `pembelians` VALUES
(1,'PBL-202608-0001','2026-08-05 00:00:00',55000.00,1,'completed','2026-08-05 04:56:40','2026-08-05 04:56:41');
/*!40000 ALTER TABLE `pembelians` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `personal_access_tokens`
--

DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) unsigned NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  KEY `personal_access_tokens_expires_at_index` (`expires_at`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `personal_access_tokens`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `personal_access_tokens` WRITE;
/*!40000 ALTER TABLE `personal_access_tokens` DISABLE KEYS */;
INSERT INTO `personal_access_tokens` VALUES
(3,'App\\Models\\User',1,'user-token','5662141b4944d29a453f892ad90069e7b8f6a676f24677b47fb8d0d9f024077a','[\"user\"]','2026-08-05 04:57:44',NULL,'2026-08-04 23:26:34','2026-08-05 04:57:44');
/*!40000 ALTER TABLE `personal_access_tokens` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `produks`
--

DROP TABLE IF EXISTS `produks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `produks` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `kode` varchar(255) DEFAULT NULL,
  `deskripsi` varchar(255) DEFAULT NULL,
  `harga_beli` decimal(12,2) DEFAULT NULL,
  `harga_jual` decimal(12,2) DEFAULT NULL,
  `stok` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `produks`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `produks` WRITE;
/*!40000 ALTER TABLE `produks` DISABLE KEYS */;
INSERT INTO `produks` VALUES
(1,'PRD-0001','Indomie Goreng',2800.00,3500.00,150,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(2,'PRD-0002','Indomie Soto',2800.00,3500.00,120,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(3,'PRD-0003','Teh Botol Sosro',4000.00,5000.00,90,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(4,'PRD-0004','Air Mineral 600ml',2000.00,3000.00,200,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(5,'PRD-0005','Roti Coklat',3500.00,5000.00,80,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(6,'PRD-0006','Susu Ultra Milk 250ml',5000.00,6500.00,70,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(7,'PRD-0007','Chitato Sapi Panggang',7000.00,8500.00,49,'2026-08-04 22:16:04','2026-08-05 04:56:25'),
(8,'PRD-0008','Qtela Singkong',5500.00,7000.00,69,'2026-08-04 22:16:04','2026-08-05 04:56:40'),
(9,'PRD-0009','SilverQueen Mini',9000.00,11000.00,40,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(10,'PRD-0010','Good Day Cappuccino',2500.00,3500.00,100,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(11,'PRD-0011','Roma Kelapa',4500.00,5500.00,90,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(12,'PRD-0012','Oreo Vanilla',6000.00,7500.00,60,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(13,'PRD-0013','Pocari Sweat',6000.00,8000.00,50,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(14,'PRD-0014','Mizone',4500.00,6000.00,69,'2026-08-04 22:16:04','2026-08-05 04:56:03'),
(15,'PRD-0015','Pulpy Orange',5500.00,7000.00,65,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(16,'PRD-0016','Le Minerale 1.5L',4500.00,6000.00,40,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(17,'PRD-0017','Nabati Wafer',1800.00,2500.00,150,'2026-08-04 22:16:04','2026-08-04 22:16:04'),
(18,'PRD-0018','Taro Net',4500.00,6000.00,80,'2026-08-04 22:16:05','2026-08-04 22:16:05'),
(19,'PRD-0019','Nextar Brownies',2000.00,3000.00,120,'2026-08-04 22:16:05','2026-08-04 22:16:05'),
(20,'PRD-0020','Aqua Gelas',600.00,1000.00,500,'2026-08-04 22:16:05','2026-08-04 22:16:05'),
(21,'PRD-0023','Mie Gacoan',1500.00,2000.00,10,'2026-08-04 23:41:52','2026-08-04 23:42:20'),
(22,'PRD-0023','Mie Kulul',15000.00,20001.00,0,'2026-08-04 23:41:52','2026-08-04 23:42:20');
/*!40000 ALTER TABLE `produks` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `santris`
--

DROP TABLE IF EXISTS `santris`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `santris` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `nis` varchar(15) DEFAULT NULL,
  `rfid_tag` varchar(255) DEFAULT NULL,
  `nama` varchar(255) DEFAULT NULL,
  `tingkat_kelas` tinyint(4) DEFAULT NULL,
  `saldo` decimal(12,2) DEFAULT NULL,
  `pin` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `limit_trx` decimal(12,2) DEFAULT NULL,
  `total_trx` decimal(12,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `santris`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `santris` WRITE;
/*!40000 ALTER TABLE `santris` DISABLE KEYS */;
INSERT INTO `santris` VALUES
(1,'240001','RFID0001','Ahmad Fauzi',NULL,94916.00,'$2y$12$NgyB9jRjd4NMxbLV5whEEuUzNMWcy0y/QxODHChZos5dCyq7tIzeq','$2y$12$jaf82tw2i6i.OFk4IkYyoO826xpp.rxXsOdW905V4CiVg.GWXroFW',50000.00,47000.00,'2026-08-04 22:16:06','2026-08-05 04:57:03'),
(2,'240002','RFID0002','Muhammad Rizki',NULL,183725.00,'$2y$12$nrAvFLe5MsUO1FNVMrm9PO20uMGv/iQ6v.EED4UIejTULg7ezHIZi','$2y$12$BvDkc8hYfWY4OoO57G.waOuUstZ79k.Rq0npZRLbFgIQOmECv/JCm',50000.00,6000.00,'2026-08-04 22:16:07','2026-08-05 04:57:37'),
(3,'240003','RFID0003','Abdul Aziz',NULL,151596.00,'$2y$12$CCOIZwnOsrePEoGFktBSZu8AXhwDFaMTJLWQyZ9bgA2goeY1R5Nem','$2y$12$5r9X2YHK39SZv0pcHKiN2u52cu8IpecQQOlsUdoLhz2C1yolUiByC',50000.00,8500.00,'2026-08-04 22:16:08','2026-08-05 04:56:25'),
(4,'240004','RFID0004','Fajar Ramadhan',NULL,231211.00,'$2y$12$7dTkBlYcq1Tds7MwpkOWzeLLqyWktHzAfw69e2p4qrcfm87Rwgvg.','$2y$12$U5zdsH7hqHTTSzDWqLav1eKTHUsr4HHvRxtbBfCARfw5XKIrLPjl2',50000.00,0.00,'2026-08-04 22:16:09','2026-08-04 22:16:09'),
(5,'240005','RFID0005','Yusuf Maulana',NULL,185252.00,'$2y$12$GEeY8vaRZBPgYQNQftuGoeIBtB8WGTRqPijh71uFqG22oU1Jbkf/W','$2y$12$K5UpJRVZ.cNdiD3JGkBh..1x9RpnmJy6Pn80XYsZGnwnHmeARL4SG',50000.00,0.00,'2026-08-04 22:16:10','2026-08-04 22:16:10'),
(6,'240006','RFID0006','Ali Imron',NULL,162816.00,'$2y$12$AGF17aKDxPu8LdCg3PGGFuakQcOuFVPJmFDlRn4BYHh6VKUgpcamy','$2y$12$HL1xLbPd9g7DhukLjSqYTuzzXU2YZnK0VnK1yNM/IA26s3Ua.Hx4i',50000.00,0.00,'2026-08-04 22:16:10','2026-08-04 22:16:10'),
(7,'240007','RFID0007','Bagas Pratama',NULL,129864.00,'$2y$12$7Sgjy2V.Va7iRJ6kAU5/Uu3RF3vUQkNY00J17W1LKwuOgpc/hIaCC','$2y$12$l7gO1Yhn0OP3filAMsyFHurRJcRxyPHvSeOQIlbuolrZHJMXlK0zC',50000.00,0.00,'2026-08-04 22:16:11','2026-08-04 22:16:11'),
(8,'240008','RFID0008','Dimas Saputra',NULL,60105.00,'$2y$12$/XIDAmu2MivrX3OP0nmNFevT3/2qrJzkM7lGtPsUQE2uoIXqAHW1.','$2y$12$A0LNN5sB2KOPMuMYqf8QQeXnmaM4eNTXCt2puKFGL3quLvValOave',50000.00,0.00,'2026-08-04 22:16:12','2026-08-04 22:16:12'),
(9,'240009','RFID0009','Fikri Hidayat',NULL,85207.00,'$2y$12$8LnlejY2REMTyMvV64tj2OjbFYCYbqspH0cF9OwAawQtZ6sNgU52G','$2y$12$ohE7CbZk3LSSGd/rXgUu2.bTzytxtoogAC3M9FMP1Lxgo/tRactai',50000.00,0.00,'2026-08-04 22:16:13','2026-08-04 22:16:13'),
(10,'240010','RFID0010','Hafidz Rahman',NULL,125101.00,'$2y$12$ZcpT4FA74HAva/lU3L60xu6jS484yu63n/RPANSqGzyeXxIhMEpK2','$2y$12$0ScGsXBy3pFUySzh7y9Z1eIy7D1CU/DGQ2fbwk8fzUII/zX1mb4lK',50000.00,0.00,'2026-08-04 22:16:14','2026-08-04 22:16:14'),
(11,'240011','RFID0011','Ilham Maulana',NULL,262471.00,'$2y$12$BRjbPFJ4azz.HURJYbAMNeOy8pPk3pzXncGFUocR6C6HVTOadVVk6','$2y$12$WL/YwCW2r/6EKSGxOnFZhOOzNBRxHUfTWG9P1Ygqi71HlpOUGqz46',50000.00,0.00,'2026-08-04 22:16:14','2026-08-04 22:16:14'),
(12,'240012','RFID0012','Junaedi',NULL,59964.00,'$2y$12$0x5ZvgrCgbUd1wilgDd.uu9nwWVd.0f.SXe4nGLYM/IrZt8Ku.GPe','$2y$12$8/qmA11E6BjsSbr3bFf5g.OaSP7DIUNpuGtpbPb37v7hX5ZRqQ5Lq',50000.00,0.00,'2026-08-04 22:16:15','2026-08-04 22:16:15'),
(13,'240013','RFID0013','Khoirul Anam',NULL,93166.00,'$2y$12$mp0ffZLowE2.2e0kFW0b4.2U01N3d8VioATTImxYRAfORlilOMzHu','$2y$12$DspTXAF.IDNTAlBKtD39k.l.lyJ3BqQvfbXwTpgY7E05FRTKusObS',50000.00,0.00,'2026-08-04 22:16:16','2026-08-04 22:16:16'),
(14,'240014','RFID0014','Lukman Hakim',NULL,80996.00,'$2y$12$Ua2Tf8fF70sTMy/0zYqwFedDGE78utgPYvy/S8UQ4ZBCLgvbsaHoC','$2y$12$AQUZE.6z4inB3MTAcQdAg.Ld5UDuTqw4QHgdwDmogvrjlAtEGuLtC',50000.00,0.00,'2026-08-04 22:16:17','2026-08-04 22:16:17'),
(15,'240015','RFID0015','Miftahul Huda',NULL,93940.00,'$2y$12$Jj8OYC7pViTYul6BL466C.PNgoeRYlOoi1SMHWBzmp7SN5KB/SsAu','$2y$12$iWkNZuiGvKGK81BRKVqk6eiCrSaqzKQApqMJoWqrrnblLuRmgh0qW',50000.00,0.00,'2026-08-04 22:16:17','2026-08-04 22:16:17'),
(16,'240016','RFID0016','Naufal Akbar',NULL,221401.00,'$2y$12$Lu0Vdgt2k1do7QBbRsbnK.WYctfxZdEQRBkZ.JyAhwdO6eaNYGoiq','$2y$12$1y4MYxqIupEL1HDGROUIBeqGzHO5ODLFZIUx4ol7fexPPpmp4.I4S',50000.00,0.00,'2026-08-04 22:16:18','2026-08-04 22:16:18'),
(17,'240017','RFID0017','Rizky Firmansyah',NULL,122143.00,'$2y$12$BtLOjlBtGIIvx5DXJweaLOGuAqPdYk/NalzlzwoQxzLtbY/VI8zqi','$2y$12$hUCctQdJMr7Q/QSAUfNCCeiG9c8InAmancifm1DDzl6NYds1JmMoC',50000.00,0.00,'2026-08-04 22:16:19','2026-08-04 22:16:19'),
(18,'240018','RFID0018','Syahrul Ramadhan',NULL,179007.00,'$2y$12$tnbr9zgr7mJKovPuFz3AQ.hmAM1g1bWud/5CBL/db4VCKUeRSqVwK','$2y$12$3Fav1/7g30/X6UmzXYxzPeQ51e1yGG4sP63ODDTxM5OnSr9B8gDj2',50000.00,0.00,'2026-08-04 22:16:20','2026-08-04 22:16:20'),
(19,'240019','RFID0019','Taufik Hidayat',NULL,252733.00,'$2y$12$qfqQvJD6D/MOQtLVN4sNeeK0rhsRCw.rmq8Nscbxi3fBtx7aSgvi.','$2y$12$KBkxyhKUIn3gx4gKZiODW.QZ1dqDm9Vj7d59DjXgsMUDdziml1qsG',50000.00,0.00,'2026-08-04 22:16:21','2026-08-04 22:16:21'),
(20,'240020','RFID0020','Wildan Maulana',NULL,290721.00,'$2y$12$RsUp3koJQbY7VhUAng5Ut.tOFaRE6v.zkIZFahkoc2.kQ0E0Y.5.q','$2y$12$gM53CCowH448BRXtYETVEObkQL5fxP7FJ1nxFz.WWkLxhMRHN3ws2',50000.00,0.00,'2026-08-04 22:16:22','2026-08-04 22:16:22');
/*!40000 ALTER TABLE `santris` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
INSERT INTO `sessions` VALUES
('2aDrmGAQpgnNm47ZKLGVaeUBJYD0fRbgqXMASPwS',NULL,'127.0.0.1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.131.0 Chrome/148.0.7778.280 Electron/42.7.0 Safari/537.36','eyJfdG9rZW4iOiI2NE1iVkZVaFFMV2RZdHFQaTM3bHFrTVBROWZFaVplVFJOZFROUUI0IiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9sb2dpbiIsInJvdXRlIjpudWxsfSwiX2ZsYXNoIjp7Im9sZCI6W10sIm5ldyI6W119fQ==',1785911135),
('8oP7WJqkJ34UEwyV6fBq8yh8vheXlzvxVOujAkT1',NULL,'127.0.0.1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36','eyJfdG9rZW4iOiJSd0JnWUVyQWJCQWdCUmxsYVR4bm9jbWVOYVZnWVRQV1Zwc3hmbkJ2IiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9wcm9kdWsiLCJyb3V0ZSI6bnVsbH0sIl9mbGFzaCI6eyJvbGQiOltdLCJuZXciOltdfX0=',1785922330),
('hzgeDCxbmPWJmDNWfyjCa5JwhIn62WvrDUyNE7dF',NULL,'127.0.0.1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36','eyJfdG9rZW4iOiJrZDlUY3Z0ZXRqUEpOeGJOck9nZGRmUmxqWDVGaVFPWVE5V203TlRYIiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9rYXNpciIsInJvdXRlIjpudWxsfSwiX2ZsYXNoIjp7Im9sZCI6W10sIm5ldyI6W119fQ==',1785930906);
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `topup_histories`
--

DROP TABLE IF EXISTS `topup_histories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `topup_histories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `santri_id` int(11) DEFAULT NULL,
  `tanggal` datetime DEFAULT NULL,
  `nominal` decimal(12,2) DEFAULT NULL,
  `saldo_akhir` decimal(10,2) NOT NULL DEFAULT 0.00,
  `status` varchar(255) DEFAULT NULL,
  `pengguna_id` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `topup_histories`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `topup_histories` WRITE;
/*!40000 ALTER TABLE `topup_histories` DISABLE KEYS */;
INSERT INTO `topup_histories` VALUES
(1,1,'2026-08-05 11:56:48',20000.00,114916.00,'Dibatalkan',1,'2026-08-05 04:56:48','2026-08-05 04:57:03'),
(2,2,'2026-08-05 11:57:37',20000.00,183725.00,'Berhasil',1,'2026-08-05 04:57:37','2026-08-05 04:57:37');
/*!40000 ALTER TABLE `topup_histories` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `transaksis`
--

DROP TABLE IF EXISTS `transaksis`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `transaksis` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `kode_trx` varchar(255) NOT NULL,
  `santri_id` int(11) DEFAULT NULL,
  `pengguna_id` int(11) DEFAULT NULL,
  `total` decimal(12,2) DEFAULT NULL,
  `is_insidental` tinyint(1) NOT NULL DEFAULT 0,
  `keterangan_insidental` varchar(255) DEFAULT NULL,
  `saldo_akhir` decimal(10,2) NOT NULL DEFAULT 0.00,
  `status` enum('PAID','VOID') NOT NULL DEFAULT 'PAID',
  `tanggal` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `transaksis_kode_trx_unique` (`kode_trx`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transaksis`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `transaksis` WRITE;
/*!40000 ALTER TABLE `transaksis` DISABLE KEYS */;
INSERT INTO `transaksis` VALUES
(1,'TRX-202608-0001',1,1,47000.00,1,'Bayar berobat di klinik',94916.00,'PAID','2026-08-05 04:55:46','2026-08-05 04:55:46','2026-08-05 04:55:46',NULL),
(2,'TRX-202608-0002',2,1,6000.00,0,NULL,163725.00,'PAID','2026-08-05 04:56:03','2026-08-05 04:56:03','2026-08-05 04:56:03',NULL),
(3,'TRX-202608-0003',3,1,8500.00,0,NULL,151596.00,'PAID','2026-08-05 04:56:25','2026-08-05 04:56:25','2026-08-05 04:56:25',NULL);
/*!40000 ALTER TABLE `transaksis` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `nama` varchar(255) NOT NULL,
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(255) NOT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES
(1,'admin','admin','$2y$12$QMzcMiKwyeX4ycZ5MhoytOUdnQWBLsrsyHNz2afw99gb.1oyrSVZG','m',NULL,'2026-08-04 22:16:05','2026-08-04 22:16:05'),
(2,'kasir','kasir','$2y$12$Xp8Ee2G/jdSjkSrPwFbniunPP2xihP74gh.KsOOXyCxuQvhfZf6r6','m',NULL,'2026-08-04 22:16:06','2026-08-04 22:16:06');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2026-08-05 18:59:01
