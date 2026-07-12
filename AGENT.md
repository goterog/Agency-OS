# Manifiesto y Enfoque del Agente de Desarrollo (AGENT.md)

Este documento define la filosofía de desarrollo, la aproximación de trabajo y las reglas operativas de los Agentes de IA en el repositorio de **Agency OS**.

---

## 💡 Aproximación de Trabajo y Filosofía

Nuestra metodología se basa en la construcción iterativa guiada por el valor inmediato. Priorizamos la validación visual y de flujos de interacción (Playground / Frontend) para obtener alineación con el usuario antes de integrar backend complejo.

### Principios Fundamentales:
1. **Simple (Simplicidad)**:
   - Evitar la sobre-ingeniería. Preferir componentes React claros y de propósito único.
   - Usar Vanilla CSS con variables globales en lugar de agregar frameworks CSS pesados a menos que se requiera explícitamente.
2. **Funcional (Funcionalidad)**:
   - Priorizar flujos operativos tangibles y útiles para una agencia inmobiliaria real.
   - Cada componente en la UI debe ser interactivo y proveer retroalimentación visual clara (micro-animaciones, cambios de estado).
3. **Escalable (Escalabilidad)**:
   - Mantener contratos de datos estrictos (por ejemplo, el esquema definido de `properties.json`) que faciliten el desacoplamiento futuro hacia APIs y bases de datos en la nube (como Supabase o Firebase).
   - Componentización estricta: Separar lógica de ruteo (`src/pages`) de la lógica de presentación (`src/components`).

---

## 🛠️ Reglas Obligatorias de Documentación para Agentes

Para garantizar la mantenibilidad y consistencia del proyecto, cada sesión de desarrollo que involucre nuevas implementaciones debe cumplir con el siguiente flujo de documentación:

### 1. Actualización Exhaustiva del `README.md`
Al finalizar las implementaciones de una sesión:
- El agente **debe** actualizar el [README.md](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/README.md) agregando nuevos módulos, scripts de inicio, dependencias agregadas o flujos conceptuales creados.

### 2. Revisión de Arquitectura
- Evaluar si los cambios alteran el flujo de datos de la aplicación o agregan componentes clave.
- De ser así, se debe actualizar [docs/ARCHITECTURE.md](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/docs/ARCHITECTURE.md) detallando la nueva arquitectura.

### 3. Preservación del Idioma
- Toda la documentación (`README.md`, `ARCHITECTURE.md`, `AGENT.md`) debe redactarse en **Español** para mantener coherencia con el idioma base del proyecto.

---

## 🎨 Guía de Desarrollo de Interfaz (Aesthetics)
- **Tema Oscuro y Glassmorphism**: Respetar los estilos visuales premium globales de `index.css`.
- **Efectos Activos**: Agregar micro-animaciones (e.g. `transform: scale(1.02)`, transiciones y estados de carga) en botones, tarjetas y gráficos para hacer la UI dinámica y viva.
