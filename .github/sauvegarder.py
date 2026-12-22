# Sauvegarde de nuit des données de l'espace créateur (comptes, publications, photos)
# Copie sur le serveur IONOS dans /sauvegardes (hors du site public), garde 30 jours.
import os, sys, stat, datetime, paramiko
hote, user = os.environ["HOTE"], os.environ["UTILISATEUR"]
mdp = os.environ.get("MOT_DE_PASSE", "").strip()
t = paramiko.Transport((hote, 22)); t.start_client(timeout=30)
try:
    t.auth_password(user, mdp)
except Exception:
    t.auth_interactive(user, lambda title, instr, prompts: [mdp for _ in prompts])
sftp = paramiko.SFTPClient.from_transport(t)

def existe(p):
    try: sftp.stat(p); return True
    except IOError: return False
def mkdirs(p):
    cur = ""
    for part in p.strip("/").split("/"):
        cur += "/" + part
        if not existe(cur): sftp.mkdir(cur)
def copier(src, dst):
    with sftp.open(src, "rb") as a, sftp.open(dst, "wb") as b:
        b.write(a.read())

jour = datetime.datetime.utcnow().strftime("%Y-%m-%d")
racine = "/sauvegardes"
mkdirs(f"{racine}/{jour}/donnees")
n = 0
if existe("/public/donnees"):
    for f in sftp.listdir("/public/donnees"):
        if f.endswith(".json"):
            copier(f"/public/donnees/{f}", f"{racine}/{jour}/donnees/{f}"); n += 1
# Photos : copie seulement les nouvelles (miroir)
m = 0
def miroir(src, dst):
    global m
    mkdirs(dst)
    for e in sftp.listdir_attr(src):
        s, d = f"{src}/{e.filename}", f"{dst}/{e.filename}"
        if stat.S_ISDIR(e.st_mode): miroir(s, d)
        elif e.filename != ".htaccess" and not existe(d): copier(s, d); m += 1
if existe("/public/medias"): miroir("/public/medias", f"{racine}/medias")
# Nettoyage : on garde 30 jours
limite = (datetime.datetime.utcnow() - datetime.timedelta(days=30)).strftime("%Y-%m-%d")
for d in sftp.listdir(racine):
    if len(d) == 10 and d[4] == "-" and d < limite:
        for root in [f"{racine}/{d}/donnees", f"{racine}/{d}"]:
            if existe(root):
                for f in sftp.listdir(root):
                    try: sftp.remove(f"{root}/{f}")
                    except IOError: pass
                sftp.rmdir(root)
print(f"::notice::Sauvegarde du {jour} : {n} fichiers de données, {m} nouvelles photos")
