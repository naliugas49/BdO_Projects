import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  Save,
  X,
} from "lucide-react";

/* 
====================================================================
📘 COMPONENTE PRINCIPAL: App
Gestor de tickets dividido por secciones ("políticas" o apartados)
====================================================================
*/
const App = () => {
  // --- ESTADOS GLOBALES ---
  const [sections, setSections] = useState([]); // Lista de secciones con sus tickets
  const [searchTerm, setSearchTerm] = useState(""); // Texto para buscar tickets o usuarios
  const [currentView, setCurrentView] = useState("main"); // Vista actual: "main" o "section-detail"
  const [selectedSection, setSelectedSection] = useState(null); // Sección seleccionada para gestionar
  const [newSectionName, setNewSectionName] = useState(""); // Nombre del nuevo apartado
  const [showAddSection, setShowAddSection] = useState(false); // Controla si se muestra el modal
  const [expandedSections, setExpandedSections] = useState(new Set()); // Secciones desplegadas en vista principal

  // --- CARGA INICIAL DE DATOS DESDE EL BACKEND ---
  useEffect(() => {
    const fetchSections = async () => {
      try {
        const response = await fetch("http://localhost:3001/api/sections");
        if (response.ok) {
          const data = await response.json();
          // Normalizamos IDs y aseguramos que sean strings únicos
          const sectionsWithId = data.map((section) => ({
            id: String(section._id ?? section.id),
            name: section.name,
            items: (section.items || []).map((item) => ({
              // Preferimos _id si existe; si no, generamos un id temporal único
              id: String(
                item._id ?? item.id ?? `${Date.now()}-${Math.random()}`
              ),
              ticket: item.ticket ?? "",
              users: Array.isArray(item.users) ? item.users : [],
            })),
          }));
          setSections(sectionsWithId);
        } else {
          console.error("fetchSections: respuesta no ok", response.status);
        }
      } catch (error) {
        console.error("Error al cargar secciones:", error);
      }
    };
    fetchSections();
  }, []);

  // --- ABRIR/CERRAR SECCIÓN EN LISTA PRINCIPAL ---
  const toggleSection = (sectionId) => {
    const newExpanded = new Set(expandedSections);
    newExpanded.has(sectionId)
      ? newExpanded.delete(sectionId)
      : newExpanded.add(sectionId);
    setExpandedSections(newExpanded);
  };

  // --- CREAR NUEVA SECCIÓN ---
  const addSection = async () => {
    if (newSectionName.trim()) {
      try {
        const response = await fetch("http://localhost:3001/api/sections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newSectionName.trim(),
            items: [],
          }),
        });
        if (response.ok) {
          const newSection = await response.json();
          setSections((prev) => [
            ...prev,
            {
              id: String(newSection._id ?? newSection.id),
              name: newSection.name,
              items: [],
            },
          ]);
          // Reset del formulario
          setNewSectionName("");
          setShowAddSection(false);
        } else {
          console.error("addSection: respuesta no ok", response.status);
        }
      } catch (error) {
        console.error("Error al crear sección:", error);
      }
    }
  };

  // --- SAVE SECTION ITEMS (centraliza persistencia) ---
  // Recibe la lista completa de items que queremos que la sección tenga y persiste.
  const saveSectionItems = async (sectionId, itemsArray) => {
    const localSection = sections.find((s) => s.id === sectionId);
    if (!localSection) {
      console.error("saveSectionItems: sección no encontrada", sectionId);
      return false;
    }

    try {
      // Enviamos la lista completa al backend para reemplazar los items de la sección
      const response = await fetch(
        `http://localhost:3001/api/sections/${sectionId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: localSection.name,
            items: itemsArray,
          }),
        }
      );

      if (!response.ok) {
        console.error("saveSectionItems: respuesta no ok", response.status);
        return false;
      }

      const updatedSection = await response.json();

      // Normalizar y eliminar duplicados (por seguridad)
      const seen = new Set();
      const cleanItems = (updatedSection.items || []).reduce((acc, i) => {
        const realId = String(
          i._id ?? i.id ?? `${Date.now()}-${Math.random()}`
        );
        if (!seen.has(realId)) {
          seen.add(realId);
          acc.push({
            id: realId,
            ticket: i.ticket ?? "",
            users: Array.isArray(i.users) ? i.users : [],
          });
        }
        return acc;
      }, []);

      // Actualizamos el estado global en un solo lugar
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                id: String(updatedSection._id ?? s.id),
                name: updatedSection.name ?? s.name,
                items: cleanItems,
              }
            : s
        )
      );

      return true;
    } catch (err) {
      console.error("Error en saveSectionItems:", err);
      return false;
    }
  };

  // --- ACTUALIZAR UN ITEM EXISTENTE (usa saveSectionItems) ---
  // Mantengo la función por compatibilidad si la llamas desde otro sitio.
  // eslint-disable-next-line no-unused-vars
  const handleUpdateItem = async (sectionId, itemId, updatedItem) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    // Construimos el array completo reemplazando el item
    const updatedItems = section.items.map((item) =>
      item.id === itemId ? updatedItem : item
    );
    return await saveSectionItems(sectionId, updatedItems);
  };

  // --- ELIMINAR ITEM (ahora persiste en backend correctamente) ---
  const handleDeleteItem = async (sectionId, itemId) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    const updatedItems = section.items.filter((i) => i.id !== itemId);

    const ok = await saveSectionItems(sectionId, updatedItems);
    if (!ok) {
      // Si falla, mantenemos el estado tal cual y avisamos
      alert("Error al eliminar el ticket en el servidor. Intenta de nuevo.");
    }
  };

  // --- ELIMINAR SECCIÓN ---
  const handleDeleteSection = async (sectionId) => {
    try {
      const response = await fetch(
        `http://localhost:3001/api/sections/${sectionId}`,
        {
          method: "DELETE",
        }
      );
      if (response.ok) {
        setSections((prev) => prev.filter((s) => s.id !== sectionId));
        // Si estaba expandida, la cerramos
        if (expandedSections.has(sectionId)) {
          const newExpanded = new Set(expandedSections);
          newExpanded.delete(sectionId);
          setExpandedSections(newExpanded);
        }
      } else {
        console.error("handleDeleteSection: respuesta no ok", response.status);
      }
    } catch (error) {
      console.error("Error al eliminar sección:", error);
    }
  };

  // --- FILTRAR RESULTADOS EN LA VISTA PRINCIPAL ---
  const getFilteredSections = () => {
    if (!searchTerm.trim()) return sections;

    return sections
      .map((section) => {
        const sectionMatches = section.name
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

        const filteredItems = (section.items || []).filter(
          (item) =>
            String(item.ticket)
              .toLowerCase()
              .includes(searchTerm.toLowerCase()) ||
            item.users.some((user) =>
              user.toLowerCase().includes(searchTerm.toLowerCase())
            )
        );

        if (sectionMatches || filteredItems.length > 0) {
          return {
            ...section,
            items: filteredItems.length > 0 ? filteredItems : section.items,
          };
        }
        return null;
      })
      .filter(Boolean);
  };

  const filteredSections = getFilteredSections();

  /* ============================================================
     COMPONENTE INTERNO: SectionDetail
     Muestra y gestiona los tickets de una sección específica
     - Aquí están las operaciones de crear/editar/guardar locales,
       pero la persistencia se hace con saveSectionItems.
  ============================================================ */
  const SectionDetail = ({ section }) => {
    const [editingItem, setEditingItem] = useState(null);
    const [creatingItem, setCreatingItem] = useState(false); // Modo creación
    const [localTicket, setLocalTicket] = useState("");
    const [localUsers, setLocalUsers] = useState("");
    const [loadingSave, setLoadingSave] = useState(false); // opcional: evitar dobles clicks

    // --- INICIAR EDICIÓN DE UN ITEM EXISTENTE ---
    const startEditing = (item) => {
      // Aseguramos que solo un id se ponga en editingItem
      setEditingItem(item.id);
      setCreatingItem(false);
      setLocalTicket(item.ticket ?? "");
      setLocalUsers((item.users || []).join(", "));
    };

    // --- GUARDAR CAMBIOS O NUEVO ITEM ---
    const saveItem = async () => {
      const ticketTrim = localTicket.trim();
      const usersTrim = localUsers.trim();

      // Validación
      if (!ticketTrim || !usersTrim) {
        alert("Por favor completa todos los campos antes de guardar.");
        return;
      }

      if (loadingSave) return; // evitar doble submit
      setLoadingSave(true);

      const usersArray = usersTrim
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);

      try {
        if (creatingItem) {
          // Crear nuevo item (id temporal)
          const newItem = {
            id: String(Date.now() + "-" + Math.floor(Math.random() * 10000)),
            ticket: ticketTrim,
            users: usersArray,
          };

          // Construimos la lista completa que queremos persistir
          const updatedItems = [...(section.items || []), newItem];

          const ok = await saveSectionItems(section.id, updatedItems);
          if (!ok) {
            alert("Error al guardar el nuevo ticket. Inténtalo de nuevo.");
            setLoadingSave(false);
            return;
          }

          setCreatingItem(false);
        } else if (editingItem) {
          // Editar item existente: construir lista con reemplazo
          const updatedItems = (section.items || []).map((i) =>
            i.id === editingItem
              ? { ...i, ticket: ticketTrim, users: usersArray }
              : i
          );

          const ok = await saveSectionItems(section.id, updatedItems);
          if (!ok) {
            alert("Error al guardar el ticket editado. Inténtalo de nuevo.");
            setLoadingSave(false);
            return;
          }
        }
      } finally {
        // Reset estados locales siempre
        setEditingItem(null);
        setLocalTicket("");
        setLocalUsers("");
        setLoadingSave(false);
      }
    };

    // --- CANCELAR CREACIÓN O EDICIÓN ---
    const cancelEditing = () => {
      setEditingItem(null);
      setCreatingItem(false);
      setLocalTicket("");
      setLocalUsers("");
    };

    // --- ENTRAR EN MODO DE CREACIÓN ---
    const startCreating = () => {
      setCreatingItem(true);
      setEditingItem(null);
      setLocalTicket("");
      setLocalUsers("");
    };

    // --- RENDER: aseguramos items únicos por id antes de mapear ---
    const uniqueItems = Array.from(
      new Map((section.items || []).map((i) => [i.id, i])).values()
    );

    // DEBUG: ver ids en consola (opcional)
    // console.log("SectionDetail items ids:", uniqueItems.map(i => i.id));

    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentView("main")}
              className="flex items-center text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ChevronLeftIcon className="w-5 h-5 mr-2" />
              Volver a Apartados
            </button>
            <h1 className="text-2xl font-bold text-gray-800">{section.name}</h1>
            <div></div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-700">
                Tickets y Usuarios
              </h2>
              <button
                onClick={startCreating}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4 mr-2" />
                Agregar Ticket
              </button>
            </div>

            <div className="space-y-4">
              {/* FORMULARIO DE NUEVO TICKET */}
              {creatingItem && (
                <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Número de Ticket
                      </label>
                      <input
                        type="text"
                        value={localTicket}
                        onChange={(e) => setLocalTicket(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Ej: INC-001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Usuarios (separados por comas)
                      </label>
                      <input
                        type="text"
                        value={localUsers}
                        onChange={(e) => setLocalUsers(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Ej: juan.perez, maria.gomez"
                      />
                    </div>
                    <div className="flex space-x-2 pt-2">
                      <button
                        onClick={saveItem}
                        disabled={loadingSave}
                        className="flex items-center px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        <Save className="w-4 h-4 mr-1" />
                        Guardar
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="flex items-center px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                      >
                        <X className="w-4 h-4 mr-1" />
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* LISTA DE ITEMS (únicos) */}
              {uniqueItems.map((item) => (
                <div
                  key={item.id}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  {editingItem === item.id ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Número de Ticket
                        </label>
                        <input
                          type="text"
                          value={localTicket}
                          onChange={(e) => setLocalTicket(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Ej: INC-001"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Usuarios (separados por comas)
                        </label>
                        <input
                          type="text"
                          value={localUsers}
                          onChange={(e) => setLocalUsers(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Ej: juan.perez, maria.gomez"
                        />
                      </div>
                      <div className="flex space-x-2 pt-2">
                        <button
                          onClick={saveItem}
                          disabled={loadingSave}
                          className="flex items-center px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          Guardar
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="flex items-center px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                        >
                          <X className="w-4 h-4 mr-1" />
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">
                          Ticket: {item.ticket}
                        </div>
                        <div className="text-sm text-gray-600 mt-1">
                          Usuarios: {item.users.join(", ")}
                        </div>
                      </div>
                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => startEditing(item)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(section.id, item.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* ============================================================
     RENDER PRINCIPAL SEGÚN LA VISTA ACTUAL
  ============================================================ */
  if (currentView === "section-detail" && selectedSection) {
    const fullSection = sections.find((s) => s.id === selectedSection.id);
    return <SectionDetail section={fullSection || selectedSection} />;
  }

  /* ============================================================
     VISTA PRINCIPAL - LISTADO DE SECCIONES
  ============================================================ */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header principal */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img
                src="/bdo-logo.png"
                alt="Logo"
                className="h-10 w-10 object-contain"
              />
              <h1 className="text-2xl font-bold text-gray-800">
                Control de Políticas
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              {/* Campo de búsqueda */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Buscar apartado, ticket o usuario..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-80"
                />
              </div>
              {/* Botón nuevo apartado */}
              <button
                onClick={() => setShowAddSection(true)}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nueva Política
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Modal: Crear nuevo apartado */}
      {showAddSection && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Crear Nuevo Apartado</h3>
              <button
                onClick={() => setShowAddSection(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Nombre del apartado"
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyPress={(e) => e.key === "Enter" && addSection()}
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setShowAddSection(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={addSection}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Listado principal de secciones */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {filteredSections.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No se encontraron resultados</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSections.map((section) => {
              const displayItems = searchTerm.trim()
                ? (section.items || []).filter(
                    (item) =>
                      String(item.ticket)
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                      item.users.some((user) =>
                        user.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                  )
                : section.items || [];

              return (
                <div
                  key={section.id}
                  className="bg-white rounded-lg shadow-md overflow-hidden"
                >
                  {/* Encabezado de cada apartado */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => toggleSection(section.id)}
                  >
                    <div className="flex items-center flex-1">
                      {expandedSections.has(section.id) ? (
                        <ChevronDown className="w-5 h-5 text-gray-500 mr-3" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-500 mr-3" />
                      )}
                      <h2 className="text-xl font-semibold text-gray-800">
                        {section.name}
                      </h2>
                      <span className="ml-3 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-sm">
                        {displayItems.length} resultados
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const fullSection = sections.find(
                            (s) => s.id === section.id
                          );
                          setSelectedSection(fullSection || section);
                          setCurrentView("section-detail");
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                      >
                        Gestionar
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSection(section.id);
                        }}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Cuerpo expandible */}
                  {expandedSections.has(section.id) && (
                    <div className="border-t border-gray-200 p-4 bg-gray-50">
                      {displayItems.length === 0 ? (
                        <p className="text-gray-500 text-center py-4">
                          {searchTerm.trim()
                            ? "No hay resultados en este apartado"
                            : "No hay tickets en este apartado"}
                        </p>
                      ) : (
                        <div className="grid gap-3">
                          {/* Normalizamos items aquí también para la vista expandida */}
                          {Array.from(
                            new Map(displayItems.map((i) => [i.id, i])).values()
                          ).map((item) => (
                            <div
                              key={item.id}
                              className="bg-white p-3 rounded border border-gray-200"
                            >
                              <div className="font-medium text-gray-900">
                                Ticket: {item.ticket}
                              </div>
                              <div className="text-sm text-gray-600 mt-1">
                                Usuarios: {item.users.join(", ")}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

// --- ÍCONO VOLVER (Chevron Izquierda) ---
const ChevronLeftIcon = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 19l-7-7 7-7"
    />
  </svg>
);

export default App;
