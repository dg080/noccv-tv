<?php
// NOS CV TV – Espace créateur : comptes, publications, validation
date_default_timezone_set('Europe/Paris');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

const SITE = 'https://noscv-tv.com';
const EXPED = 'contact@noscv-tv.com';
const ADMIN = 'contact@noscv-tv.com';
const ADMINS = ['contact@noscv-tv.com', 'dgnoscvtv@gmail.com'];
define('DATA', dirname(__DIR__) . '/donnees');
define('MEDIAS', dirname(__DIR__) . '/medias');

// Types de publication : prix, lien de paiement Stripe, validation par l'équipe, page du site
const TYPES = [
  'annonce'   => ['nom' => 'Annonce de service', 'prix' => 2,  'stripe' => 'https://buy.stripe.com/fZubJ3gf3bir6arclbfw400', 'valider' => false, 'page' => 'services.html'],
  'evenement' => ['nom' => 'Événement',          'prix' => 2,  'stripe' => 'https://buy.stripe.com/fZubJ3gf3bir6arclbfw400', 'valider' => false, 'page' => 'agenda.html'],
  'histoire'  => ['nom' => 'Histoire',           'prix' => 2,  'stripe' => 'https://buy.stripe.com/fZubJ3gf3bir6arclbfw400', 'valider' => false, 'page' => 'diaspora.html'],
  'podcast'   => ['nom' => 'Podcast',            'prix' => 2,  'stripe' => 'https://buy.stripe.com/fZubJ3gf3bir6arclbfw400', 'valider' => false, 'page' => 'podcasts.html'],
  'boutique'  => ['nom' => 'Produit en boutique','prix' => 2,  'stripe' => 'https://buy.stripe.com/fZubJ3gf3bir6arclbfw400', 'valider' => false, 'page' => 'boutique.html'],
  'video'     => ['nom' => 'Vidéo',              'prix' => 0,  'stripe' => '',                                                 'valider' => true,  'page' => 'replay.html'],
  'morceau'   => ['nom' => 'Morceau',            'prix' => 20, 'stripe' => 'https://buy.stripe.com/00w28t7Ix1HRgP5gBrfw401', 'valider' => true,  'page' => 'musique.html'],
  'clip'      => ['nom' => 'Clip',               'prix' => 50, 'stripe' => 'https://buy.stripe.com/cNi9AV0g5cmv56n2KBfw402', 'valider' => true,  'page' => 'musique.html'],
];

function sortir($data, $code = 200) { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erreur($msg, $code = 400) { sortir(['ok' => false, 'message' => $msg], $code); }
function txt($v, $max = 300) { $v = is_string($v) ? $v : ''; $v = str_replace("\0", '', $v); $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $v); return mb_substr(trim($v), 0, $max); }
function ligne($v, $max = 200) { return preg_replace('/\s+/u', ' ', txt($v, $max)); }

if (!is_dir(DATA)) @mkdir(DATA, 0755, true);
if (!is_dir(MEDIAS)) @mkdir(MEDIAS, 0755, true);

// Lecture / écriture des fichiers de données, sous verrou
$VERROU = fopen(DATA . '/.verrou', 'c');
function lire($nom) { $f = DATA . "/$nom.json"; if (!is_file($f)) return []; $d = json_decode(file_get_contents($f), true); return is_array($d) ? $d : []; }
function ecrire($nom, $d) { $f = DATA . "/$nom.json"; $t = "$f.tmp"; file_put_contents($t, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT)); rename($t, $f); }
function verrou($ecrire = false) { global $VERROU; flock($VERROU, $ecrire ? LOCK_EX : LOCK_SH); }

function envoyerMail($a, $sujet, $corps) {
  $h = "From: NOS CV TV <" . EXPED . ">\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n";
  return @mail($a, '=?UTF-8?B?' . base64_encode($sujet) . '?=', chunk_split(base64_encode($corps)), $h, '-f' . EXPED);
}

// Session
session_name('ncv_createur');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
$action0 = $_GET['action'] ?? '';
if (isset($_COOKIE['ncv_createur']) || in_array($action0, ['code', 'connexion'], true)) session_start();
$moi = $_SESSION['email'] ?? '';
$estAdmin = $moi && in_array($moi, ADMINS, true);

$action = $_GET['action'] ?? '';
$methode = $_SERVER['REQUEST_METHOD'];
if ($methode === 'POST' && ($_SERVER['HTTP_X_NCV'] ?? '') !== '1') erreur('Requête refusée.', 403);

function limite($cle, $max, $fenetre) {
  $f = sys_get_temp_dir() . '/ncv_lim_' . md5($cle);
  $e = @json_decode(@file_get_contents($f), true) ?: ['t' => time(), 'n' => 0];
  if (time() - $e['t'] > $fenetre) $e = ['t' => time(), 'n' => 0];
  $e['n']++; @file_put_contents($f, json_encode($e));
  return $e['n'] <= $max;
}
function slugifier($s) {
  $s = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s;
  $s = strtolower(preg_replace('/[^A-Za-z0-9]+/', '-', $s));
  return trim($s, '-') ?: 'createur';
}
function profilPrive($c) { return ['prenom' => $c['prenom'] ?? '', 'nom_famille' => $c['nom_famille'] ?? '', 'type' => $c['type'] ?? '', 'nom' => $c['nom'] ?? '', 'slug' => $c['slug'] ?? '', 'bio' => $c['bio'] ?? '', 'ville' => $c['ville'] ?? '', 'photo' => $c['photo'] ?? '', 'reseaux' => $c['reseaux'] ?? (object)[], 'langue' => $c['langue'] ?? 'fr', 'notif_email' => !empty($c['notif_email']), 'suivis' => $c['suivis'] ?? []]; }
function profilPublic($c) { return ['nom' => $c['nom'] ?? '', 'slug' => $c['slug'] ?? '', 'bio' => $c['bio'] ?? '', 'ville' => $c['ville'] ?? '', 'photo' => $c['photo'] ?? '', 'reseaux' => ($c['type'] ?? '') === 'createur' ? ($c['reseaux'] ?? (object)[]) : (object)[]]; }
function notifierAbonnes($pub, $comptes) {
  $auteur = $comptes[$pub['email']] ?? []; $slug = $auteur['slug'] ?? ''; if (!$slug) return;
  $notifs = lire('notifications'); $change = false;
  foreach ($comptes as $mail => $c) {
    if ($mail === $pub['email'] || !in_array($slug, $c['suivis'] ?? [], true)) continue;
    $l = $notifs[$mail] ?? [];
    array_unshift($l, ['id' => bin2hex(random_bytes(4)), 'date' => date('c'), 'texte' => ($auteur['nom'] ?? 'Un créateur') . ' a publié « ' . $pub['titre'] . ' »', 'lien' => 'publication.html?id=' . $pub['id'], 'photo' => $auteur['photo'] ?? '', 'lu' => false]);
    $notifs[$mail] = array_slice($l, 0, 100); $change = true;
    if (!empty($c['notif_email'])) envoyerMail($mail, ($auteur['nom'] ?? 'Un créateur') . ' a publié sur NOS CV TV', "Bonjour,\n\n" . ($auteur['nom'] ?? '') . " que vous suivez vient de publier : « {$pub['titre']} ».\n" . SITE . "/publication.html?id={$pub['id']}\n\nPour ne plus recevoir ces e-mails, changez vos paramètres : " . SITE . "/espace-createur.html#parametres\n\nL’équipe NOS CV TV");
  }
  if ($change) ecrire('notifications', $notifs);
}
function itemPublic($p, $comptes) {
  $c = $comptes[$p['email']] ?? [];
  $q = $p; unset($q['email'], $q['paiement']);
  $q['createur'] = profilPublic($c);
  return $q;
}
function besoinConnexion() { global $moi; if (!$moi) erreur('Connectez-vous d’abord.', 401); }

switch ($action) {

// 1. Recevoir un code de connexion par e-mail
case 'code':
  $email = strtolower(ligne($_POST['email'] ?? '', 120));
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erreur('Adresse e-mail invalide.');
  $ip = $_SERVER['REMOTE_ADDR'] ?? '';
  if (!limite("code:$email", 5, 3600) || !limite("codeip:$ip", 20, 3600)) erreur('Trop de demandes. Réessayez dans une heure.', 429);
  $code = (string)random_int(100000, 999999);
  verrou(true); $codes = lire('codes');
  foreach ($codes as $k => $v) if ($v['exp'] < time()) unset($codes[$k]);
  $codes[$email] = ['h' => password_hash($code, PASSWORD_DEFAULT), 'exp' => time() + 900, 'essais' => 0];
  ecrire('codes', $codes); verrou(false);
  $ok = envoyerMail($email, "Votre code de connexion NOS CV TV : $code",
    "Bonjour,\n\nVoici votre code pour entrer dans votre espace créateur NOS CV TV :\n\n    $code\n\nIl est valable 15 minutes. Si vous n’avez rien demandé, ignorez simplement ce message.\n\nL’équipe NOS CV TV\n" . SITE);
  if (!$ok) erreur('L’e-mail n’a pas pu partir. Réessayez dans un instant.', 500);
  sortir(['ok' => true]);

// 2. Se connecter avec le code
case 'connexion':
  $email = strtolower(ligne($_POST['email'] ?? '', 120));
  $code = preg_replace('/\D/', '', $_POST['code'] ?? '');
  verrou(true); $codes = lire('codes'); $c = $codes[$email] ?? null;
  if (!$c || $c['exp'] < time()) { verrou(false); erreur('Ce code a expiré. Demandez-en un nouveau.'); }
  if ($c['essais'] >= 5) { unset($codes[$email]); ecrire('codes', $codes); verrou(false); erreur('Trop d’essais. Demandez un nouveau code.'); }
  if (!password_verify($code, $c['h'])) { $codes[$email]['essais']++; ecrire('codes', $codes); verrou(false); erreur('Code incorrect.'); }
  unset($codes[$email]); ecrire('codes', $codes);
  $comptes = lire('comptes');
  if (!isset($comptes[$email])) $comptes[$email] = ['nom' => '', 'slug' => '', 'bio' => '', 'ville' => '', 'cree' => date('c')];
  ecrire('comptes', $comptes); verrou(false);
  session_regenerate_id(true); $_SESSION['email'] = $email;
  sortir(['ok' => true]);

case 'deconnexion':
  $_SESSION = []; session_destroy(); sortir(['ok' => true]);

// 3. Mon compte
case 'moi':
  if (!$moi) sortir(['ok' => true, 'connecte' => false]);
  verrou(); $comptes = lire('comptes'); verrou(false);
  sortir(['ok' => true, 'connecte' => true, 'email' => $moi, 'admin' => $estAdmin, 'profil' => profilPrive($comptes[$moi] ?? []), 'types' => TYPES]);

case 'profil':
  besoinConnexion();
  $prenom = ligne($_POST['prenom'] ?? '', 40); $nomF = ligne($_POST['nom_famille'] ?? '', 40);
  if (mb_strlen($prenom) < 1 || mb_strlen($nomF) < 1) erreur('Le prénom et le nom sont obligatoires.');
  $type = ($_POST['type_compte'] ?? '') === 'createur' ? 'createur' : 'membre';
  $nom = ligne($_POST['nom'] ?? '', 60); if (mb_strlen($nom) < 2) $nom = "$prenom $nomF";
  verrou(true); $comptes = lire('comptes');
  $slug = $comptes[$moi]['slug'] ?? '';
  if (!$slug || slugifier($nom) !== preg_replace('/-\d+$/', '', $slug)) {
    $base = slugifier($nom); $slug = $base; $i = 2;
    $pris = array_column(array_filter($comptes, fn($c, $e) => $e !== $moi, ARRAY_FILTER_USE_BOTH), 'slug');
    while (in_array($slug, $pris, true)) $slug = $base . '-' . $i++;
  }
  $reseaux = [];
  foreach (['instagram', 'facebook', 'tiktok', 'youtube', 'site'] as $r) { $v = ligne($_POST["reseau_$r"] ?? '', 200); if ($v && preg_match('#^https://#i', $v)) $reseaux[$r] = $v; }
  $langue = in_array($_POST['langue'] ?? 'fr', ['fr', 'pt', 'en', 'es', 'nl', 'it', 'de'], true) ? ($_POST['langue'] ?? 'fr') : 'fr';
  $photo = $comptes[$moi]['photo'] ?? '';
  if (!empty($_FILES['photo']) && ($_FILES['photo']['error'] ?? 4) === UPLOAD_ERR_OK) {
    if ($_FILES['photo']['size'] > 5 * 1024 * 1024) { verrou(false); erreur('La photo dépasse 5 Mo.'); }
    $info = @getimagesize($_FILES['photo']['tmp_name']);
    $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$info[2] ?? 0] ?? null;
    if (!$ext) { verrou(false); erreur('La photo doit être en JPG, PNG ou WebP.'); }
    $dir = MEDIAS . '/profils'; if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $nomP = bin2hex(random_bytes(8)) . ".$ext";
    if (move_uploaded_file($_FILES['photo']['tmp_name'], "$dir/$nomP")) { if ($photo && is_file(dirname(__DIR__) . "/$photo")) @unlink(dirname(__DIR__) . "/$photo"); $photo = "medias/profils/$nomP"; }
  }
  if (($_POST['retirer_photo'] ?? '') === '1' && $photo) { @unlink(dirname(__DIR__) . "/$photo"); $photo = ''; }
  $comptes[$moi] = array_merge($comptes[$moi] ?? [], ['prenom' => $prenom, 'nom_famille' => $nomF, 'type' => $type, 'nom' => $nom, 'slug' => $slug, 'bio' => txt($_POST['bio'] ?? '', 600), 'ville' => ligne($_POST['ville'] ?? '', 60),
    'photo' => $photo, 'reseaux' => $reseaux, 'langue' => $langue, 'notif_email' => ($_POST['notif_email'] ?? '0') === '1']);
  ecrire('comptes', $comptes); verrou(false);
  sortir(['ok' => true, 'profil' => profilPrive($comptes[$moi])]);

case 'suivre':
  besoinConnexion();
  $slug = preg_replace('/[^a-z0-9-]/', '', $_POST['slug'] ?? '');
  verrou(true); $comptes = lire('comptes'); $l = $comptes[$moi]['suivis'] ?? [];
  if (in_array($slug, $l, true)) { $l = array_values(array_diff($l, [$slug])); $suivi = false; } else { $l[] = $slug; $suivi = true; }
  $comptes[$moi]['suivis'] = $l; ecrire('comptes', $comptes); verrou(false);
  sortir(['ok' => true, 'suivi' => $suivi]);

case 'notifs':
  if (!$moi) sortir(['ok' => true, 'connecte' => false, 'non_lues' => 0, 'notifications' => []]);
  verrou(); $n = lire('notifications')[$moi] ?? []; verrou(false);
  sortir(['ok' => true, 'connecte' => true, 'non_lues' => count(array_filter($n, fn($x) => !$x['lu'])), 'notifications' => $n]);

case 'notifs_lues':
  besoinConnexion();
  verrou(true); $all = lire('notifications'); foreach ($all[$moi] ?? [] as $k => $x) $all[$moi][$k]['lu'] = true; ecrire('notifications', $all); verrou(false);
  sortir(['ok' => true]);

case 'stat':
  $id = preg_replace('/[^a-z0-9-]/', '', $_POST['id'] ?? '');
  $ev = $_POST['ev'] ?? '';
  if (!$id || !in_array($ev, ['vue', 'clic', 'favori', 'defavori'], true)) erreur('Requête invalide.');
  $ip = $_SERVER['REMOTE_ADDR'] ?? '';
  if (!limite("stat:$ip", 300, 3600)) sortir(['ok' => true]);
  $pays = ligne($_POST['pays'] ?? '', 40); if (!preg_match('/^[\p{L} .\'’-]{2,40}$/u', $pays)) $pays = 'Autre';
  verrou(); $pubs = lire('publications'); verrou(false);
  $existe = false; foreach ($pubs as $x) if ($x['id'] === $id && $x['statut'] === 'en_ligne') $existe = true;
  if (!$existe) sortir(['ok' => true]);
  if (!is_dir(DATA . '/stats')) @mkdir(DATA . '/stats', 0755, true);
  verrou(true); $f = "stats/$id"; $st = lire($f); $j = date('Y-m-d');
  $d = $st[$j] ?? ['vue' => 0, 'clic' => 0, 'favori' => 0, 'pays' => []];
  if ($ev === 'defavori') $d['favori'] = $d['favori'] - 1; else $d[$ev] = ($d[$ev] ?? 0) + 1;
  if ($ev === 'vue') $d['pays'][$pays] = ($d['pays'][$pays] ?? 0) + 1;
  $st[$j] = $d; ecrire($f, $st); verrou(false);
  sortir(['ok' => true]);

case 'mes_stats':
  besoinConnexion();
  verrou(); $pubs = lire('publications'); $comptes = lire('comptes'); verrou(false);
  $slug = $comptes[$moi]['slug'] ?? ''; $abonnes = 0;
  foreach ($comptes as $c) if ($slug && in_array($slug, $c['suivis'] ?? [], true)) $abonnes++;
  $out = [];
  foreach ($pubs as $x) if ($x['email'] === $moi) $out[] = ['id' => $x['id'], 'titre' => $x['titre'], 'type' => $x['type'], 'statut' => $x['statut'], 'jours' => (object)lire('stats/' . $x['id'])];
  sortir(['ok' => true, 'abonnes' => $abonnes, 'publications' => $out, 'aujourdhui' => date('Y-m-d')]);

case 'mes_suivis':
  besoinConnexion();
  verrou(); $comptes = lire('comptes'); $pubs = lire('publications'); verrou(false);
  $out = [];
  foreach ($comptes[$moi]['suivis'] ?? [] as $slug) foreach ($comptes as $mail => $c) if (($c['slug'] ?? '') === $slug && ($c['type'] ?? '') === 'createur') {
    $n = count(array_filter($pubs, fn($x) => $x['email'] === $mail && $x['statut'] === 'en_ligne'));
    $out[] = profilPublic($c) + ['publications' => $n];
  }
  sortir(['ok' => true, 'createurs' => $out]);

case 'supprimer_compte':
  besoinConnexion();
  verrou(true); $comptes = lire('comptes'); $pubs = lire('publications'); $ids = [];
  foreach ($pubs as $k => $p) if ($p['email'] === $moi) { $ids[] = $p['id']; unset($pubs[$k]); }
  if (!empty($comptes[$moi]['photo'])) @unlink(dirname(__DIR__) . '/' . $comptes[$moi]['photo']);
  unset($comptes[$moi]); ecrire('comptes', $comptes); $nn = lire('notifications'); unset($nn[$moi]); ecrire('notifications', $nn); ecrire('publications', array_values($pubs)); verrou(false);
  foreach ($ids as $id) { $dir = MEDIAS . "/$id"; if (is_dir($dir)) { foreach (glob("$dir/*") as $f) @unlink($f); @rmdir($dir); } }
  $_SESSION = []; session_destroy();
  sortir(['ok' => true]);

// 4. Mes publications
case 'mes':
  besoinConnexion();
  verrou(); $pubs = lire('publications'); verrou(false);
  $mes = array_values(array_filter($pubs, fn($p) => $p['email'] === $moi));
  usort($mes, fn($a, $b) => strcmp($b['cree'], $a['cree']));
  sortir(['ok' => true, 'publications' => $mes]);

// 5. Publier
case 'publier':
  besoinConnexion();
  if (!limite("pub:$moi", 30, 86400)) erreur('Trop de publications aujourd’hui.', 429);
  $type = $_POST['type'] ?? ''; if (!isset(TYPES[$type])) erreur('Type de publication inconnu.');
  $T = TYPES[$type];
  $titre = ligne($_POST['titre'] ?? '', 120); if (mb_strlen($titre) < 3) erreur('Le titre est obligatoire.');
  $desc = txt($_POST['description'] ?? '', 3000); if (mb_strlen($desc) < 10) erreur('Ajoutez une description d’au moins 10 caractères.');
  $lien = ligne($_POST['lien'] ?? '', 300);
  if ($lien && !preg_match('#^https://#i', $lien)) erreur('Le lien doit commencer par https://');
  if (in_array($type, ['video', 'morceau', 'clip', 'podcast'], true) && !$lien) erreur('Ajoutez le lien de votre contenu (YouTube, SoundCloud, Spotify…).');
  verrou(); $comptes = lire('comptes'); verrou(false);
  if (empty($comptes[$moi]['nom'])) erreur('Renseignez d’abord votre profil.');
  if (($comptes[$moi]['type'] ?? '') !== 'createur') erreur('Passez votre compte en compte créateur pour publier.');
  $id = date('ymd') . '-' . bin2hex(random_bytes(4));
  $ref = $T['prix'] > 0 ? 'NCV-' . strtoupper(substr($id, 0, 6) . '-' . substr($id, 7, 4)) : '';
  // Photos
  $photos = [];
  if (!empty($_FILES['photos'])) {
    $f = $_FILES['photos']; $n = is_array($f['name']) ? count($f['name']) : 0;
    for ($i = 0; $i < min($n, 6); $i++) {
      if (($f['error'][$i] ?? 4) !== UPLOAD_ERR_OK) continue;
      if ($f['size'][$i] > 8 * 1024 * 1024) erreur('Une photo dépasse 8 Mo.');
      $info = @getimagesize($f['tmp_name'][$i]);
      $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$info[2] ?? 0] ?? null;
      if (!$ext) erreur('Les photos doivent être en JPG, PNG ou WebP.');
      $dir = MEDIAS . "/$id"; if (!is_dir($dir)) @mkdir($dir, 0755, true);
      $nom = sprintf('%02d-%s.%s', $i + 1, bin2hex(random_bytes(4)), $ext);
      if (move_uploaded_file($f['tmp_name'][$i], "$dir/$nom")) $photos[] = "medias/$id/$nom";
    }
  }
  $statut = $T['valider'] ? 'en_attente' : 'en_ligne';
  $pub = [
    'id' => $id, 'email' => $moi, 'type' => $type, 'titre' => $titre, 'description' => $desc,
    'ville' => ligne($_POST['ville'] ?? '', 80), 'lien' => $lien, 'prix_affiche' => ligne($_POST['prix'] ?? '', 40),
    'date' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $_POST['date'] ?? '') ? $_POST['date'] : '',
    'telephone' => ligne($_POST['telephone'] ?? '', 30), 'contact_email' => filter_var($_POST['contact_email'] ?? '', FILTER_VALIDATE_EMAIL) ? $_POST['contact_email'] : '',
    'photos' => $photos, 'statut' => $statut, 'reference' => $ref,
    'paiement' => $T['prix'] > 0 ? 'a_verifier' : 'gratuit', 'cree' => date('c'), 'mise_en_avant' => '',
  ];
  verrou(true); $pubs = lire('publications'); $pubs[] = $pub; ecrire('publications', $pubs); verrou(false);
  if ($statut === 'en_ligne') { verrou(true); notifierAbonnes($pub, lire('comptes')); verrou(false); }
  $nomC = $comptes[$moi]['nom'];
  envoyerMail(ADMIN, ($ref ? "[$ref] " : '') . "Espace créateur : " . $T['nom'] . " – $titre – $nomC",
    "Nouvelle publication depuis l’espace créateur.\n\nType : {$T['nom']}\nTitre : $titre\nCréateur : $nomC ($moi)\n" .
    ($ref ? "Référence de paiement : $ref ({$T['prix']} €)\n" : "Publication gratuite\n") .
    ($T['valider'] ? "\n→ À VALIDER : elle n’apparaîtra qu’après votre accord.\n" : "\n→ Déjà en ligne. Vérifiez le paiement dans Stripe avec la référence ; sinon retirez-la.\n") .
    "\nPage d’administration : " . SITE . "/admin-ncv.html\n");
  $url = $T['stripe'] ? $T['stripe'] . '?client_reference_id=' . rawurlencode($ref) . '&prefilled_email=' . rawurlencode($moi) : '';
  sortir(['ok' => true, 'publication' => $pub, 'paiement_url' => $url]);

case 'supprimer':
  besoinConnexion();
  $id = preg_replace('/[^a-z0-9-]/', '', $_POST['id'] ?? '');
  verrou(true); $pubs = lire('publications'); $trouve = false;
  foreach ($pubs as $k => $p) if ($p['id'] === $id && ($p['email'] === $moi || $estAdmin)) { $trouve = true; unset($pubs[$k]); }
  if ($trouve) ecrire('publications', array_values($pubs)); verrou(false);
  if (!$trouve) erreur('Publication introuvable.', 404);
  $dir = MEDIAS . "/$id"; if ($id && is_dir($dir)) { foreach (glob("$dir/*") as $f) @unlink($f); @rmdir($dir); }
  sortir(['ok' => true]);

// 6. Données publiques (pour les pages du site)
case 'public':
  verrou(); $pubs = lire('publications'); $comptes = lire('comptes'); verrou(false);
  $types = array_filter(explode(',', $_GET['types'] ?? ''));
  $u = $_GET['u'] ?? '';
  $out = [];
  foreach ($pubs as $p) {
    if ($p['statut'] !== 'en_ligne') continue;
    if ($types && !in_array($p['type'], $types, true)) continue;
    if ($u && ($comptes[$p['email']]['slug'] ?? '') !== $u) continue;
    $out[] = itemPublic($p, $comptes);
  }
  $now = date('c');
  usort($out, function ($a, $b) use ($now) {
    $ma = ($a['mise_en_avant'] ?? '') > $now ? 1 : 0; $mb = ($b['mise_en_avant'] ?? '') > $now ? 1 : 0;
    return $mb <=> $ma ?: strcmp($b['cree'], $a['cree']);
  });
  $profil = null;
  if ($u) foreach ($comptes as $c) if (($c['slug'] ?? '') === $u && ($c['type'] ?? '') === 'createur') $profil = profilPublic($c);
  header('Cache-Control: public, max-age=60');
  $suivi = $moi && $u && in_array($u, $comptes[$moi]['suivis'] ?? [], true);
  if ($u) header('Cache-Control: no-store');
  sortir(['ok' => true, 'publications' => $out, 'createur' => $profil, 'suivi' => $suivi, 'connecte' => (bool)$moi]);

case 'item':
  $id = preg_replace('/[^a-z0-9-]/', '', $_GET['id'] ?? '');
  verrou(); $pubs = lire('publications'); $comptes = lire('comptes'); verrou(false);
  foreach ($pubs as $p) if ($p['id'] === $id && ($p['statut'] === 'en_ligne' || $p['email'] === $moi || $estAdmin)) sortir(['ok' => true, 'publication' => itemPublic($p, $comptes)]);
  erreur('Cette publication n’existe pas ou n’est plus en ligne.', 404);

// 7. Administration
case 'admin_liste':
  if (!$estAdmin) erreur('Accès réservé.', 403);
  verrou(); $pubs = lire('publications'); $comptes = lire('comptes'); verrou(false);
  foreach ($pubs as &$p) $p['createur'] = profilPublic($comptes[$p['email']] ?? []); unset($p);
  usort($pubs, fn($a, $b) => strcmp($b['cree'], $a['cree']));
  sortir(['ok' => true, 'publications' => $pubs, 'comptes' => count($comptes)]);

case 'admin_statut':
  if (!$estAdmin) erreur('Accès réservé.', 403);
  $id = preg_replace('/[^a-z0-9-]/', '', $_POST['id'] ?? '');
  $statut = $_POST['statut'] ?? ''; $paiement = $_POST['paiement'] ?? '';
  verrou(true); $pubs = lire('publications'); $cible = null;
  foreach ($pubs as &$p) if ($p['id'] === $id) {
    if (in_array($statut, ['en_ligne', 'refuse', 'retire'], true)) $p['statut'] = $statut;
    if (in_array($paiement, ['paye', 'a_verifier'], true)) $p['paiement'] = $paiement;
    if (isset($_POST['mise_en_avant'])) { $j = (int)$_POST['mise_en_avant']; $p['mise_en_avant'] = $j > 0 ? date('c', time() + $j * 86400) : ''; }
    $cible = $p;
  } unset($p);
  if ($cible) ecrire('publications', $pubs); verrou(false);
  if (!$cible) erreur('Publication introuvable.', 404);
  if ($statut === 'en_ligne') { verrou(true); notifierAbonnes($cible, lire('comptes')); verrou(false); }
  if ($statut === 'en_ligne') envoyerMail($cible['email'], 'Votre publication est en ligne sur NOS CV TV', "Bonjour,\n\nBonne nouvelle : « {$cible['titre']} » est maintenant en ligne.\n" . SITE . "/publication.html?id={$cible['id']}\n\nL’équipe NOS CV TV");
  if ($statut === 'refuse') envoyerMail($cible['email'], 'Votre publication sur NOS CV TV', "Bonjour,\n\n« {$cible['titre']} » n’a pas été retenue pour la mise en ligne. Si vous avez payé, vous serez remboursé(e) en totalité.\nPour toute question : " . EXPED . "\n\nL’équipe NOS CV TV");
  sortir(['ok' => true, 'publication' => $cible]);

// 8. Signaler un contenu
case 'signaler':
  $ip = $_SERVER['REMOTE_ADDR'] ?? '';
  if (!limite("signal:$ip", 10, 3600)) erreur('Trop de signalements. Réessayez plus tard.', 429);
  $motifs = ['inapproprie' => 'Contenu choquant ou inapproprié', 'arnaque' => 'Arnaque ou fausse annonce', 'droits' => 'Atteinte aux droits d’auteur', 'personne' => 'Atteinte à une personne (vie privée, harcèlement)', 'autre' => 'Autre'];
  $motif = $_POST['motif'] ?? ''; if (!isset($motifs[$motif])) erreur('Choisissez une raison.');
  $page = ligne($_POST['page'] ?? '', 300);
  if (!preg_match('#^/[A-Za-z0-9._/-]*(\?[A-Za-z0-9=&_.-]*)?$#', parse_url($page, PHP_URL_PATH) . (parse_url($page, PHP_URL_QUERY) ? '?' . parse_url($page, PHP_URL_QUERY) : ''))) $page = '';
  $titre = ligne($_POST['titre'] ?? '', 160);
  $message = txt($_POST['message'] ?? '', 1500);
  $email = filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL) ? $_POST['email'] : '';
  $id = preg_replace('/[^a-z0-9-]/', '', $_POST['id'] ?? '');
  verrou(true); $sig = lire('signalements');
  $sig[] = ['date' => date('c'), 'page' => $page, 'titre' => $titre, 'id' => $id, 'motif' => $motif, 'message' => $message, 'email' => $email, 'traite' => false];
  ecrire('signalements', $sig); verrou(false);
  envoyerMail(ADMIN, "Signalement : " . $motifs[$motif] . " – $titre",
    "Un visiteur a signalé un contenu.\n\nContenu : $titre\nPage : " . SITE . "$page\nRaison : {$motifs[$motif]}\n" . ($message ? "Message : $message\n" : '') . ($email ? "E-mail du visiteur : $email\n" : '') .
    "\nVous pouvez retirer une publication de la communauté depuis " . SITE . "/admin-ncv.html\n");
  sortir(['ok' => true]);

case 'admin_signalements':
  if (!$estAdmin) erreur('Accès réservé.', 403);
  verrou(); $sig = lire('signalements'); verrou(false);
  sortir(['ok' => true, 'signalements' => array_reverse($sig)]);

case 'admin_signalement_traite':
  if (!$estAdmin) erreur('Accès réservé.', 403);
  $date = $_POST['date'] ?? '';
  verrou(true); $sig = lire('signalements'); foreach ($sig as &$x) if ($x['date'] === $date) $x['traite'] = true; unset($x); ecrire('signalements', $sig); verrou(false);
  sortir(['ok' => true]);

default:
  erreur('Action inconnue.', 404);
}
