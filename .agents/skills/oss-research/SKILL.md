---
name: oss-research
description: >-
  Usar cuando el usuario quiera evaluar proyectos open source o repos de GitHub
  antes de construir una funcionalidad (p. ej. "investiga qué existe", "busca repos
  populares", "compara este repo", "no construyas desde cero"). Produce una comparativa
  en español con estrellas, licencia, actividad y recomendación Adoptar/Fork/Integrar/Construir.
---

# Investigación Open Source (oss-research)

## Pasos

1. **Descomponer la idea en capas** (p. ej. cerebro/orquestación, UI, datos/costes,
   librerías base). Buscar candidatos para cada capa por separado.
2. **Descubrir candidatos** con `search_web` (2-4 búsquedas en paralelo, incluyendo
   el año actual) y con la búsqueda de la API de GitHub:
   ```powershell
   $h=@{ 'User-Agent'='agy' }
   (Invoke-RestMethod "https://api.github.com/search/repositories?q=$([uri]::EscapeDataString('agent office pixel'))&sort=stars&per_page=6" -Headers $h).items |
     % { "{0} | {1}* | {2} | {3}" -f $_.full_name,$_.stargazers_count,$_.license.spdx_id,$_.pushed_at }
   ```
3. **Verificar métricas** (no confiar en cifras de blogs) consultando la API por repo:
   ```powershell
   $j=Invoke-RestMethod "https://api.github.com/repos/OWNER/REPO" -Headers $h
   # stargazers_count, license.spdx_id, language, pushed_at, created_at, description,
   # full_name (detecta repos renombrados/movidos)
   ```
   - Estructura del repo: `GET /repos/OWNER/REPO/git/trees/HEAD?recursive=1`.
   - Lenguajes: `GET /repos/OWNER/REPO/languages`. Actividad: `GET /repos/OWNER/REPO/commits?per_page=10`.
   - Límite sin token: 60 peticiones/hora. Agrupar todos los repos en un solo comando.
4. **Leer documentación** desde `https://raw.githubusercontent.com/OWNER/REPO/HEAD/README.md`
   (también `LICENSE`, `INSTALL.md`, `ARCHITECTURE.md`/`CODE_MAP.md` si existen). Si el archivo es grande,
   guardarlo en `scratch/` con `Set-Content` y buscar con `Select-String` en lugar de volcarlo entero.
   ⚠️ NO usar `read_url_content` sobre `github.com/...`: devuelve HTML crudo de cientos de KB.
5. **Evaluar** cada candidato con estos criterios: ⭐, actividad (`pushed_at` < 3 meses),
   antigüedad (`created_at`: un proyecto muy nuevo con muchas ⭐ puede ser hype), licencia
   (marcar `NOASSERTION`, fair-code, BSL/source-available, assets no comerciales), stack compatible
   con el proyecto, extensibilidad (plugins/API/hooks/MCP) y encaje con la visión del usuario.
6. **Entregar un informe** (artifact y `docs/research/<tema>.md`) en español con:
   TL;DR por capa → tablas por categoría → diagrama mermaid de la arquitectura propuesta →
   opciones A/B/C (esfuerzo, ventaja, riesgo) → spikes de validación → avisos de licencia.
   Indicar la fecha de consulta y si los proyectos se han probado o no.
7. **No escribir código** hasta que el usuario elija una opción.
