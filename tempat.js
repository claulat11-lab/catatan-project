// Daftar tempat untuk tab Tiket. Kode stasiun memakai kode KAI, kode bandara memakai kode IATA.
/** [kode, nama, kota, kata cari lain] */
const pisah = (s, lokal) => s.trim().split('\n').map(x => { const [k, n, c, q = ''] = x.split('|'); return { k, n, c: c || n, q: `${k} ${n} ${c || ''} ${q}`.toLowerCase(), ...(lokal && { lokal: 1 }) }; });

const JARAK_JAUH = pisah(`
GMR|Gambir|Jakarta
PSE|Pasar Senen|Jakarta
JNG|Jatinegara|Jakarta
BKS|Bekasi|Bekasi
CKR|Cikarang|Cikarang|bekasi
KW|Karawang|Karawang
CKP|Cikampek|Cikampek|karawang
PWK|Purwakarta|Purwakarta
BOP|Bogor Paledang|Bogor
SI|Sukabumi|Sukabumi
BD|Bandung|Bandung
KAC|Kiaracondong|Bandung
CMI|Cimahi|Cimahi|bandung
CB|Cibatu|Cibatu|garut
GRT|Garut|Garut
TSM|Tasikmalaya|Tasikmalaya
CI|Ciamis|Ciamis
BJR|Banjar|Banjar|jawa barat pangandaran
CN|Cirebon Kejaksan|Cirebon
CNP|Cirebon Prujakan|Cirebon
JTB|Jatibarang|Jatibarang|indramayu
HGL|Haurgeulis|Haurgeulis|indramayu
BB|Brebes|Brebes
TG|Tegal|Tegal
SLW|Slawi|Slawi|tegal
PML|Pemalang|Pemalang
PK|Pekalongan|Pekalongan
BTG|Batang|Batang
WLR|Weleri|Weleri|kendal
SMT|Semarang Tawang|Semarang
SMC|Semarang Poncol|Semarang
NBO|Ngrombo|Ngrombo|purwodadi grobogan
CU|Cepu|Cepu|blora
BJ|Bojonegoro|Bojonegoro
LMG|Lamongan|Lamongan
BBT|Babat|Babat|lamongan tuban
PWT|Purwokerto|Purwokerto|banyumas purbalingga
KYA|Kroya|Kroya|cilacap
CP|Cilacap|Cilacap
MA|Maos|Maos|cilacap
SDR|Sidareja|Sidareja|cilacap
GB|Gombong|Gombong|kebumen
KM|Kebumen|Kebumen
KTA|Kutoarjo|Kutoarjo|purworejo
WT|Wates|Wates|kulon progo yogyakarta
YK|Yogyakarta (Tugu)|Yogyakarta|jogja
LPN|Lempuyangan|Yogyakarta|jogja
KT|Klaten|Klaten
SLO|Solo Balapan|Solo|surakarta
PWS|Purwosari|Solo|surakarta
SK|Solo Jebres|Solo|surakarta
SR|Sragen|Sragen
NGW|Ngawi|Ngawi
MAG|Magetan|Magetan
MN|Madiun|Madiun|ponorogo
NJ|Nganjuk|Nganjuk
KTS|Kertosono|Kertosono|nganjuk
JG|Jombang|Jombang
MR|Mojokerto|Mojokerto
SGU|Surabaya Gubeng|Surabaya
SBI|Surabaya Pasar Turi|Surabaya
SDA|Sidoarjo|Sidoarjo
KD|Kediri|Kediri
TA|Tulungagung|Tulungagung|trenggalek
BL|Blitar|Blitar
KPN|Kepanjen|Kepanjen|malang
ML|Malang|Malang|batu
MLK|Malang Kota Lama|Malang|batu
LW|Lawang|Lawang|malang
BG|Bangil|Bangil|pasuruan
PS|Pasuruan|Pasuruan
PB|Probolinggo|Probolinggo|bromo
KK|Klakah|Klakah|lumajang
TGL|Tanggul|Tanggul|jember
JR|Jember|Jember
KBR|Kalibaru|Kalibaru|banyuwangi
KSL|Kalisetail|Kalisetail|banyuwangi
RGP|Rogojampi|Rogojampi|banyuwangi
BWI|Banyuwangi Kota|Banyuwangi
KTG|Ketapang|Banyuwangi|bali
TNK|Tanjungkarang|Bandar Lampung|lampung
KB|Kotabumi|Kotabumi|lampung
BTA|Baturaja|Baturaja
PBM|Prabumulih|Prabumulih
KPT|Kertapati|Palembang
ME|Muara Enim|Muara Enim
LT|Lahat|Lahat
LLG|Lubuk Linggau|Lubuk Linggau
MDN|Medan|Medan
TBI|Tebing Tinggi|Tebing Tinggi
SIR|Pematangsiantar|Pematangsiantar
KIS|Kisaran|Kisaran
TNB|Tanjungbalai|Tanjungbalai
RAP|Rantau Prapat|Rantau Prapat`);
/** Hanya dilayani kereta lokal, tiketnya dijual KAI. */
const LOKAL = pisah(`
SG|Serang|Serang|banten
KRA|Karangantu|Serang|banten
CLG|Cilegon|Cilegon|banten
KEN|Krenceng|Cilegon|banten
MER|Merak|Merak|cilegon banten
RK|Rangkasbitung|Rangkasbitung|lebak banten
WLT|Walantaka|Serang|banten
CJ|Cianjur|Cianjur
CBD|Cibadak|Cibadak|sukabumi
CCR|Cicurug|Cicurug|sukabumi
CBB|Cibeber|Cibeber|cianjur
LP|Lampegan|Lampegan|cianjur
PDL|Padalarang|Padalarang|bandung barat
CMD|Cimindi|Cimahi|bandung
CIR|Ciroyom|Bandung
CTH|Cikudapateuh|Bandung
GDB|Gedebage|Bandung
CMK|Cimekar|Bandung
RCK|Rancaekek|Rancaekek|bandung
HRP|Haurpugur|Haurpugur|bandung
CCL|Cicalengka|Cicalengka|bandung
NG|Nagreg|Nagreg|bandung
LBJ|Lebakjero|Lebakjero|garut
LL|Leles|Leles|garut
KLI|Klari|Klari|karawang
SDU|Sindanglaut|Sindanglaut|cirebon
GDG|Gedangan|Gedangan|sidoarjo
WR|Waru|Waru|sidoarjo surabaya
WO|Wonokromo|Surabaya
SB|Surabaya Kota|Surabaya|semut
TRK|Tarik|Tarik|sidoarjo
KRN|Krian|Krian|sidoarjo
PR|Porong|Porong|sidoarjo
SGS|Singosari|Singosari|malang
BMG|Blimbing|Malang
SBP|Sumberpucung|Sumberpucung|malang
WG|Wlingi|Wlingi|blitar
PPR|Papar|Papar|kediri
WNG|Wonogiri|Wonogiri
PD|Padang|Padang
TAB|Tabing|Padang
LA|Lubuk Alung|Lubuk Alung|padang pariaman
PMN|Pariaman|Pariaman
KTN|Kayu Tanam|Kayu Tanam|padang pariaman
BIM|Bandara Minangkabau|Padang
BIJ|Binjai|Binjai|medan
IDR|Indralaya|Indralaya|palembang ogan ilir`, 1);
export const STASIUN = [...JARAK_JAUH, ...LOKAL];

export const BANDARA = pisah(`
JKT|Semua bandara|Jakarta|soekarno hatta halim cengkareng
CGK|Soekarno-Hatta|Jakarta|cengkareng tangerang banten
HLP|Halim Perdanakusuma|Jakarta
BDO|Husein Sastranegara|Bandung
KJT|Kertajati|Majalengka|bandung cirebon
SRG|Jenderal Ahmad Yani|Semarang
YIA|Yogyakarta International|Yogyakarta|jogja kulon progo
JOG|Adisutjipto|Yogyakarta|jogja
SOC|Adi Soemarmo|Solo|surakarta
SUB|Juanda|Surabaya|sidoarjo
MLG|Abdul Rachman Saleh|Malang|batu
DHX|Dhoho|Kediri
JBB|Notohadinegoro|Jember
BWX|Banyuwangi|Banyuwangi
DPS|I Gusti Ngurah Rai|Bali|denpasar kuta badung
LOP|Zainuddin Abdul Madjid|Lombok|mataram praya
SWQ|Sultan Kaharuddin|Sumbawa Besar
BMU|Sultan M. Salahuddin|Bima
LBJ|Komodo|Labuan Bajo|flores manggarai barat
RTG|Frans Sales Lega|Ruteng|flores manggarai
BJW|Soa|Bajawa|flores ngada
ENE|H. Hasan Aroeboesman|Ende|flores
MOF|Frans Seda|Maumere|flores sikka
LKA|Gewayantana|Larantuka|flores
TMC|Lede Kalumbang|Tambolaka|sumba barat daya
WGP|Umbu Mehang Kunda|Waingapu|sumba timur
KOE|El Tari|Kupang
ABU|A.A. Bere Tallo|Atambua|belu
ARD|Mali|Alor|kalabahi
RTI|D.C. Saudale|Rote
KNO|Kualanamu|Medan|deli serdang
DTB|Sisingamangaraja XII|Silangit|danau toba siborong-borong
FLZ|Dr. F. L. Tobing|Sibolga
GNS|Binaka|Gunungsitoli|nias
BTJ|Sultan Iskandar Muda|Banda Aceh
LSW|Malikus Saleh|Lhokseumawe
MEQ|Cut Nyak Dhien|Meulaboh|nagan raya
PDG|Minangkabau|Padang|bukittinggi pariaman
PKU|Sultan Syarif Kasim II|Pekanbaru
DUM|Pinang Kampai|Dumai
BTH|Hang Nadim|Batam
TNJ|Raja Haji Fisabilillah|Tanjung Pinang|bintan
NTX|Ranai|Natuna
DJB|Sultan Thaha|Jambi
BKS|Fatmawati Soekarno|Bengkulu
PLM|Sultan Mahmud Badaruddin II|Palembang
PGK|Depati Amir|Pangkal Pinang|bangka
TJQ|H.A.S. Hanandjoeddin|Tanjung Pandan|belitung
TKG|Radin Inten II|Bandar Lampung|lampung
PNK|Supadio|Pontianak
KTG|Rahadi Oesman|Ketapang|kalimantan barat
SQG|Tebelian|Sintang
PSU|Pangsuma|Putussibau
PKY|Tjilik Riwut|Palangka Raya
PKN|Iskandar|Pangkalan Bun
SMQ|H. Asan|Sampit
BDJ|Syamsudin Noor|Banjarmasin|banjarbaru
BTW|Bersujud|Batulicin
KBU|Gusti Syamsir Alam|Kotabaru
BPN|Sultan Aji Muhammad Sulaiman|Balikpapan|ikn nusantara
AAP|A.P.T. Pranoto|Samarinda
BEJ|Kalimarau|Berau|tanjung redeb derawan
TRK|Juwata|Tarakan
TJS|Tanjung Harapan|Tanjung Selor
UPG|Sultan Hasanuddin|Makassar|maros
TRT|Toraja|Toraja
LLO|Bua|Palopo
PLW|Mutiara SIS Al-Jufri|Palu
LUW|Syukuran Aminuddin Amir|Luwuk|banggai
MOH|Morowali|Morowali
KDI|Haluoleo|Kendari
BUW|Betoambari|Baubau|buton
WNI|Matahora|Wakatobi|wangi-wangi
GTO|Djalaluddin|Gorontalo
MDC|Sam Ratulangi|Manado
AMQ|Pattimura|Ambon
LUV|Karel Sadsuitubun|Langgur|tual kei
SXK|Mathilda Batlayeri|Saumlaki
TTE|Sultan Babullah|Ternate
SOQ|Domine Eduard Osok|Sorong|raja ampat
MKW|Rendani|Manokwari
FKQ|Siboru|Fakfak
KNG|Utarom|Kaimana
BIK|Frans Kaisiepo|Biak
NBX|Douw Aturure|Nabire
TIM|Mozes Kilangin|Timika|mimika
DJJ|Dortheys Hiyo Eluay|Jayapura|sentani
WMX|Wamena|Wamena
MKQ|Mopah|Merauke
SIN|Changi|Singapura|singapore
KUL|Kuala Lumpur International|Kuala Lumpur|malaysia
PEN|Penang International|Penang|malaysia
BKK|Suvarnabhumi|Bangkok|thailand
DMK|Don Mueang|Bangkok|thailand
HKT|Phuket International|Phuket|thailand
MNL|Ninoy Aquino|Manila|filipina
SGN|Tan Son Nhat|Ho Chi Minh|vietnam
HAN|Noi Bai|Hanoi|vietnam
DAD|Da Nang International|Da Nang|vietnam
BWN|Brunei International|Bandar Seri Begawan|brunei
DIL|Presidente Nicolau Lobato|Dili|timor leste
HKG|Hong Kong International|Hong Kong
TPE|Taoyuan|Taipei|taiwan
CAN|Baiyun|Guangzhou|cina
PVG|Pudong|Shanghai|cina
PEK|Capital|Beijing|cina
ICN|Incheon|Seoul|korea
NRT|Narita|Tokyo|jepang
HND|Haneda|Tokyo|jepang
KIX|Kansai|Osaka|jepang
JED|King Abdulaziz|Jeddah|arab saudi umrah
MED|Prince Mohammad bin Abdulaziz|Madinah|arab saudi umrah
DXB|Dubai International|Dubai|uni emirat arab
DOH|Hamad International|Doha|qatar
IST|Istanbul|Istanbul|turki
SYD|Kingsford Smith|Sydney|australia
MEL|Tullamarine|Melbourne|australia
PER|Perth|Perth|australia
AMS|Schiphol|Amsterdam|belanda`);

/** Kota untuk bus dan travel: kode kota Traveloka|nama|kata cari lain. */
export const KOTA = `
102813|Jakarta|jabodetabek dki
103909|Bogor
103988|Depok
100330|Tangerang|banten
100286|Tangerang Selatan|bsd serpong ciputat pamulang
103896|Bekasi|cikarang
104307|Karawang
104750|Purwakarta
103859|Bandung
30072943|Cimahi|bandung
103916|Sukabumi
104450|Cianjur
104524|Garut
104338|Tasikmalaya
104422|Ciamis
104349|Banjar|jawa barat
107824|Pangandaran
104567|Sumedang
103832|Majalengka
104625|Kuningan
103890|Cirebon
104718|Indramayu
104594|Subang
100344|Serang|banten
100351|Cilegon|banten merak
100288|Pandeglang|banten
106728|Brebes
107034|Tegal
107039|Pemalang
106792|Pekalongan
106707|Batang
106996|Kendal
106587|Semarang
106723|Salatiga
106910|Demak
106965|Kudus
106979|Jepara
106637|Pati
106622|Rembang
106859|Blora|cepu
107101|Grobogan|purwodadi
106975|Magelang
106746|Temanggung
106843|Wonosobo|dieng
107017|Purworejo
107074|Kebumen
30072978|Purwokerto|banyumas
106824|Purbalingga
106448|Banjarnegara
106767|Cilacap
107442|Yogyakarta|jogja sleman bantul
106797|Klaten
106469|Solo|surakarta
106925|Boyolali
106876|Sragen
106604|Karanganyar
106539|Wonogiri
103673|Ngawi
103447|Madiun
103495|Magetan
103627|Ponorogo
103324|Pacitan
103247|Trenggalek
103179|Tulungagung
103566|Blitar
102798|Kediri
103810|Nganjuk
103199|Jombang
103393|Mojokerto
103570|Surabaya
103741|Sidoarjo
103476|Gresik
103396|Lamongan
103693|Tuban
103514|Bojonegoro
103760|Malang
103262|Pasuruan
103355|Probolinggo|bromo
103221|Lumajang
103361|Jember
103649|Bondowoso
103337|Situbondo
103299|Banyuwangi
102747|Denpasar|bali
104815|Mataram|lombok
104835|Bima
100133|Bandar Lampung|lampung
100127|Metro|lampung
101980|Palembang
104978|Jambi
105642|Bengkulu
101687|Padang
101757|Bukittinggi
101622|Payakumbuh
105839|Pekanbaru
105742|Dumai
106161|Medan
106205|Pematangsiantar
101116|Banda Aceh
101288|Lhokseumawe`.trim().split('\n').map(x => { const [k, c, q = ''] = x.split('|'); return { k: 'a' + k, n: c, c, q: `${c} ${q}`.toLowerCase() }; });
