# Reglas del Proyecto para Agentes de IA (.agents/AGENTS.md)

Este archivo contiene las directrices del espacio de trabajo cargadas automáticamente por los agentes de IA en este repositorio.

---

## 📌 Regla Primaria

Cualquier agente de IA que trabaje en este espacio de trabajo debe leer y seguir rigurosamente los principios de diseño, filosofía de desarrollo y ciclo de vida de la documentación definidos en el archivo raíz:
👉 [AGENT.md](../AGENT.md)

---

## 🚨 Reglas Operativas Críticas

1. **Mantener las cosas Simples, Funcionales y Escalables**:
   - Evita arquitecturas complejas o dependencias adicionales innecesarias.
   - Componentiza los elementos UI en `src/components/`.

2. **Actualizar la Documentación al Final de Cada Sesión**:
   - Tras realizar nuevas implementaciones o cambios en el código, actualiza obligatoriamente el [README.md](../README.md) y comprueba si requiere actualización [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

3. **Idioma**:
   - Redactar toda documentación y logs técnicos relevantes para el usuario en **Español**.

4. **Investigar antes de construir**:
   - Antes de implementar desde cero un módulo o funcionalidad grande (dashboards, orquestación, motores visuales, integraciones), investigar primero proyectos open source existentes que puedan desplegarse, forkearse o integrarse.
   - Usar la skill `oss-research` y presentar una comparativa (popularidad, actividad reciente, licencia, encaje con el stack React/Vite) junto con opciones **Adoptar / Fork / Integrar / Construir** antes de escribir código.
   - Guardar el informe en `docs/research/` para que la decisión quede trazada.
