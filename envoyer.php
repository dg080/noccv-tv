<?php
// NOS CV TV – reçoit les formulaires du site et les envoie à contact@noscv-tv.com
date_default_timezone_set('Europe/Paris');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

const DEST = 'contact@noscv-tv.com';
const EXPED = 'contact@noscv-tv.com';
const SITE = 'https://noscv-tv.com';
const MAX_PIECES_JOINTES = 15 * 1024 * 1024; // au-delà, fichiers seulement en lien

function repondre($ok, $msg = '') { echo json_encode(['ok' => $ok, 'message' => $msg]); exit; }
function propre($v, $max = 5000) {
    $v = is_string($v) ? $v : '';
    $v = str_replace("\0", '', $v);
    return mb_substr(trim($v), 0, $max);
}
function ligne($v) { return preg_replace('/[\r\n]+/', ' ', propre($v, 300)); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); repondre(false, 'Méthode non autorisée'); }

// Pot de miel anti-robots : ce champ caché doit rester vide
if (!empty($_POST['site_web'])) repondre(true);

// Limite simple : 30 envois par heure et par adresse IP
$ip = $_SERVER['REMOTE_ADDR'] ?? 'inconnue';
$compteur = sys_get_temp_dir() . '/noscv_' . md5($ip);
$heure = date('YmdH');
$etat = @json_decode(@file_get_contents($compteur), true) ?: [];
if (($etat['h'] ?? '') !== $heure) $etat = ['h' => $heure, 'n' => 0];
if ($etat['n'] >= 30) { http_response_code(429); repondre(false, 'Trop d’envois, réessayez plus tard.'); }
$etat['n']++;
@file_put_contents($compteur, json_encode($etat));

$type = ligne($_POST['_type'] ?? 'message');
$page = ligne($_POST['_page'] ?? '');
$titre = ligne($_POST['_titre'] ?? '');
$reference = preg_replace('/[^A-Z0-9-]/', '', strtoupper($_POST['_reference'] ?? ''));
$reference = substr($reference, 0, 20);

$types = [
    'contact' => 'Nouveau message (page Contact)',
    'contact-annonce' => 'Message pour une annonce',
    'contact-service' => 'Message pour un service',
    'newsletter' => 'Nouvelle inscription à la newsletter',
    'publication' => 'Nouvelle demande de publication',
    'retractation' => 'Demande de rétractation (remboursement à faire sous 14 jours)',
];
$sujetBase = $types[$type] ?? 'Nouveau message du site';

// Champs du formulaire (tout sauf les champs techniques)
$champs = [];
$emailClient = '';
foreach ($_POST as $k => $v) {
    if ($k === 'site_web' || $k[0] === '_') continue;
    if (is_array($v)) $v = implode(', ', array_map('propre', $v));
    $v = propre($v);
    if ($v === '') continue;
    $champs[propre($k, 80)] = $v;
    if ($emailClient === '' && filter_var($v, FILTER_VALIDATE_EMAIL) && stripos($k, 'mail') !== false) $emailClient = $v;
}
if (!$champs) repondre(false, 'Formulaire vide.');

// Fichiers : enregistrés sur le serveur, petits fichiers aussi joints au mail
$autorises = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'mp4', 'mov', 'm4v', 'webm', '3gp', 'avi'];
$liens = []; $pieces = []; $poids = 0; $dossier = null;
if (!empty($_FILES)) {
    foreach ($_FILES as $groupe) {
        $noms = (array) $groupe['name']; $tmps = (array) $groupe['tmp_name']; $errs = (array) $groupe['error']; $tailles = (array) $groupe['size'];
        foreach ($noms as $i => $nom) {
            if (($errs[$i] ?? 4) !== UPLOAD_ERR_OK || !is_uploaded_file($tmps[$i])) {
                if (($errs[$i] ?? 4) !== 4) $liens[] = "⚠ Le fichier « " . ligne($nom) . " » n’a pas pu être reçu (trop lourd ?)";
                continue;
            }
            $ext = strtolower(pathinfo($nom, PATHINFO_EXTENSION));
            if (!in_array($ext, $autorises, true)) { $liens[] = "⚠ Fichier refusé (format) : " . ligne($nom); continue; }
            if ($dossier === null) {
                $id = date('Ymd-His') . '-' . bin2hex(random_bytes(8));
                $dossier = __DIR__ . '/depots/' . $id;
                @mkdir($dossier, 0755, true);
            }
            $sur = sprintf('%02d', count($liens) + count($pieces) + 1) . '-' . preg_replace('/[^a-z0-9]+/i', '-', pathinfo($nom, PATHINFO_FILENAME));
            $sur = substr($sur, 0, 60) . '.' . $ext;
            if (@move_uploaded_file($tmps[$i], "$dossier/$sur")) {
                $url = SITE . '/depots/' . basename($dossier) . '/' . rawurlencode($sur);
                $liens[] = ligne($nom) . ' : ' . $url;
                $t = (int) ($tailles[$i] ?? 0);
                if ($poids + $t <= MAX_PIECES_JOINTES) { $pieces[] = ["$dossier/$sur", $sur]; $poids += $t; }
            }
        }
    }
}

// Corps du message
$etiquettes = ['nom_famille' => 'Nom', 'nom' => 'Nom / titre', 'prenom' => 'Prénom', 'email' => 'E-mail', 'telephone' => 'Téléphone', 'message' => 'Message', 'categorie' => 'Catégorie', 'pays' => 'Pays', 'ville' => 'Ville', 'tarif' => 'Tarif', 'description' => 'Description', 'lien' => 'Lien', 'artiste' => 'Artiste', 'formule' => 'Formule', 'date' => 'Date', 'heure' => 'Heure', 'statut' => 'Statut', 'createur' => 'Nom de créateur (chaîne)', 'date_paiement' => 'Date du paiement', 'publication' => 'Publication concernée'];
$corps = $sujetBase . "\n";
if ($reference) $corps .= "Référence de paiement : $reference\n";
if ($titre) $corps .= "Concerne : $titre\n";
if ($page) $corps .= "Page : $page\n";
$corps .= "Reçu le " . date('d/m/Y à H:i') . "\n\n";
foreach ($champs as $k => $v) {
    $lib = ($k === 'nom' && $type !== 'publication') ? 'Nom' : ($etiquettes[$k] ?? ucfirst(str_replace('_', ' ', $k)));
    $corps .= (strpos($v, "\n") !== false) ? "$lib :\n$v\n\n" : "$lib : $v\n";
}
if ($type === 'publication') $corps .= $reference
    ? "\nPaiement : dans Stripe, le paiement de cette personne porte la même référence ($reference) et son e-mail. Pas de paiement avec cette référence = pas encore payé.\n"
    : "\nPaiement : à vérifier dans votre tableau de bord Stripe avant de publier (publication gratuite si c’est une émission).\n";
if ($liens) $corps .= "\nFichiers envoyés :\n" . implode("\n", $liens) . "\n";
if ($emailClient) $corps .= "\nPour répondre, cliquez simplement sur « Répondre ».\n";

$qui = trim(($champs['prenom'] ?? '') . ' ' . ($champs['nom_famille'] ?? ($type === 'publication' ? '' : ($champs['nom'] ?? ''))));
$sujet = ($reference ? "[$reference] " : '') . $sujetBase . ($titre ? " – $titre" : '') . ($qui ? " – $qui" : '');
$sujetEnc = '=?UTF-8?B?' . base64_encode(ligne($sujet)) . '?=';

$entetes = "From: NOS CV TV <" . EXPED . ">\r\n";
if ($emailClient) $entetes .= "Reply-To: $emailClient\r\n";
$entetes .= "MIME-Version: 1.0\r\n";

if ($pieces) {
    $sep = 'noscv_' . bin2hex(random_bytes(12));
    $entetes .= "Content-Type: multipart/mixed; boundary=\"$sep\"\r\n";
    $msg = "--$sep\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($corps)) . "\r\n";
    foreach ($pieces as [$chemin, $nom]) {
        $mime = function_exists('mime_content_type') ? (mime_content_type($chemin) ?: 'application/octet-stream') : 'application/octet-stream';
        $msg .= "--$sep\r\nContent-Type: $mime; name=\"$nom\"\r\nContent-Disposition: attachment; filename=\"$nom\"\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode(file_get_contents($chemin))) . "\r\n";
    }
    $msg .= "--$sep--";
} else {
    $entetes .= "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n";
    $msg = chunk_split(base64_encode($corps));
}

$ok = @mail(DEST, $sujetEnc, $msg, $entetes, '-f' . EXPED);
if (!$ok) { http_response_code(500); repondre(false, 'L’envoi a échoué.'); }
// Accusé de réception pour une rétractation
if ($type === 'retractation' && $emailClient) {
    $ar = "Bonjour,\n\nNous avons bien reçu votre demande de rétractation le " . date('d/m/Y à H:i') . ".\n";
    if (!empty($champs['publication'])) $ar .= "Publication concernée : " . $champs['publication'] . "\n";
    $ar .= "\nVous serez remboursé(e) de la totalité du montant payé, avec le même moyen de paiement, au plus tard 14 jours après la réception de cette demande, et la publication sera retirée du site.\n\nL’équipe NOS CV TV\ncontact@noscv-tv.com\n\nNOS CV TV est édité par ID8, SARL, 66 avenue des Champs-Élysées, 75008 Paris.";
    $sAr = '=?UTF-8?B?' . base64_encode('NOS CV TV – Accusé de réception de votre rétractation') . '?=';
    @mail($emailClient, $sAr, chunk_split(base64_encode($ar)), "From: NOS CV TV <" . EXPED . ">\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n", '-f' . EXPED);
}
repondre(true, 'Envoyé');
