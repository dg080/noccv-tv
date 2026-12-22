# Envoie le site dans /public chez IONOS par SFTP
import os, sys, stat, paramiko
hote, user = os.environ["HOTE"], os.environ["UTILISATEUR"]
mdp = os.environ.get("MOT_DE_PASSE", "")
propre = mdp.strip()
if propre != mdp:
    print("::warning::Le mot de passe GitHub contenait des espaces ou un retour à la ligne, retirés automatiquement")
t = paramiko.Transport((hote, 22))
t.start_client(timeout=30)
try:
    t.auth_password(user, propre)
except Exception:
    def handler(title, instr, prompts): return [propre for _ in prompts]
    try:
        t.auth_interactive(user, handler)
    except Exception as e:
        print(f"::error::Connexion refusée par IONOS : mot de passe incorrect ({type(e).__name__})"); sys.exit(1)
sftp = paramiko.SFTPClient.from_transport(t)
def mkdirs(p):
    cur = ""
    for part in p.strip("/").split("/"):
        cur += "/" + part
        try: sftp.stat(cur)
        except IOError: sftp.mkdir(cur)
n = 0
skip = {".git", ".github"}
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in skip]
    rel = os.path.relpath(root, ".")
    dest = "/public" if rel == "." else "/public/" + rel.replace(os.sep, "/")
    mkdirs(dest)
    for f in files:
        src = os.path.join(root, f)
        tgt = dest + "/" + f
        try:
            st = sftp.stat(tgt)
            if st.st_size == os.path.getsize(src) and st.st_mtime >= int(os.path.getmtime(src)) - 1 and not f.endswith(".html") and not f.endswith(".xml"):
                continue
        except IOError:
            pass
        sftp.put(src, tgt); n += 1
print(f"::notice::Site envoyé chez IONOS ({n} fichiers mis à jour)")
