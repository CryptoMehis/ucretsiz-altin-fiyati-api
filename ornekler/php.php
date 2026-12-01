<?php
// Sunucu tarafı, 20 sn dosya önbelleği. Ücretsiz anahtar: https://mehis.com.tr/fiyat-api
function mehis_fiyatlar(): array {
    $dosya = sys_get_temp_dir() . '/mehis-fiyat.json';
    if (is_file($dosya) && time() - filemtime($dosya) < 20) {
        return json_decode(file_get_contents($dosya), true);
    }
    $ctx = stream_context_create(['http' => ['header' => 'X-Mehis-Anahtar: ' . getenv('MEHIS_ANAHTAR'), 'timeout' => 8]]);
    $govde = file_get_contents('https://api.mehis.com.tr/v1/fiyatlar', false, $ctx);
    if ($govde === false) throw new RuntimeException('Mehis API erişilemedi');
    file_put_contents($dosya, $govde);
    return json_decode($govde, true);
}

$y = mehis_fiyatlar();
foreach ($y['kalemler'] as $k) {
    if (in_array($k['kod'], ['islenmis-gram22', 'zyeni-ceyrek'], true)) {
        printf("<div>%s: %s ₺</div>\n", htmlspecialchars($k['ad']), number_format($k['satis'], 2, ',', '.'));
    }
}
echo '<p>' . $y['kaynak']['atifHtml'] . "</p>\n"; // zorunlu kaynak bağlantısı
