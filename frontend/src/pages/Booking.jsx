import LunarAction from "../components/LunarAction.jsx";
import { useEffect, useMemo, useState } from "react";
import { api, demo } from "../lib/api.js";

const initialFormValues = {
  name: "",
  email: "",
  phone: "",
  time: "",
};
const BOOKING_WINDOW_DAYS = 60;

const NAME_REGEX = /^[A-Za-zÀ-ÿÑñ\s]{2,80}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{7,12}$/;
const ALLOWED_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "yahoo.com",
  "icloud.com",
]);
const serviceSections = [
  { value: "peluqueria", label: "Peluquería" },
  { value: "cejas_pestanas", label: "Cejas y pestañas" },
  { value: "manos_unas", label: "Manos y uñas" },
  { value: "podoestetica", label: "Podoestética" },
];

export default function Booking() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formValues, setFormValues] = useState(initialFormValues);
  const [formErrors, setFormErrors] = useState({});
  const [servicios, setServicios] = useState([]);
  const [profesionales, setProfesionales] = useState([]);
  const [serviciosPorProfesional, setServiciosPorProfesional] = useState({});
  const [selectedServiceSection, setSelectedServiceSection] = useState("");
  const [selectedServicio, setSelectedServicio] = useState("");
  const [selectedProfesional, setSelectedProfesional] = useState("");
  const [acceptsProfessionalContact, setAcceptsProfessionalContact] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(new Date()));
  const [calendarAvailability, setCalendarAvailability] = useState({});
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);
  const [isLoadingHorarios, setIsLoadingHorarios] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const calendarDays = useMemo(() => buildCalendarDays(calendarMonth), [calendarMonth]);
  const selectedServiceData = useMemo(
    () => servicios.find((service) => String(service.id) === selectedServicio) || null,
    [selectedServicio, servicios],
  );
  const filteredServicios = useMemo(() => {
    if (!selectedServiceSection) return [];
    return servicios.filter(
      (service) => (service.seccion || "peluqueria") === selectedServiceSection,
    );
  }, [selectedServiceSection, servicios]);
  const availableServiceSections = useMemo(() => {
    const sectors = new Set(servicios.map(service => service.seccion || "peluqueria"));
    const known = serviceSections.filter(({ value }) => sectors.delete(value));
    const extra = Array.from(sectors, value => ({
      value,
      label: value.replace(/[_-]+/g, " ").trim().replace(/^./u, letter => letter.toUpperCase()),
    }));
    return [...known, ...extra];
  }, [servicios]);
  const profesionalesPorServicio = useMemo(() => {
    const serviceMap = {};

    profesionales.forEach((professional) => {
      const professionalServices = serviciosPorProfesional[professional.id] || [];
      professionalServices.forEach((serviceId) => {
        if (!serviceMap[serviceId]) serviceMap[serviceId] = [];
        serviceMap[serviceId].push(professional.nombre);
      });
    });

    return serviceMap;
  }, [profesionales, serviciosPorProfesional]);
  const selectedServiceProfessionals = selectedServiceData
    ? profesionalesPorServicio[String(selectedServiceData.id)] || []
    : [];

  useEffect(() => {
    let isMounted = true;

    async function loadBookingData() {
      try {
        const [nextServicios, nextProfesionales] = await Promise.all([
          api.getServicios(),
          api.getProfesionales(),
        ]);
        const serviceEntries = await Promise.all(
          nextProfesionales.map(async (professional) => {
            try {
              const professionalServices = await api.getProfesionalServicios(professional.id);
              return [professional.id, professionalServices.map((service) => String(service.id))];
            } catch {
              return [professional.id, []];
            }
          }),
        );

        if (!isMounted) return;

        setServicios(nextServicios);
        setProfesionales(nextProfesionales);
        setServiciosPorProfesional(Object.fromEntries(serviceEntries));
      } catch {
        if (!isMounted) return;
        setStatus({
          type: "error",
          message: "No pudimos cargar los turnos disponibles. Proba nuevamente mas tarde.",
        });
      }
    }

    loadBookingData();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!bookingConfirmation) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setBookingConfirmation(null);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [bookingConfirmation]);

  const profesionalesDisponibles = useMemo(() => {
    if (!selectedServicio) return profesionales;

    const withServiceData = profesionales.filter(
      (professional) => serviciosPorProfesional[professional.id]?.length > 0,
    );

    if (withServiceData.length === 0) return profesionales;

    return profesionales.filter((professional) =>
      serviciosPorProfesional[professional.id]?.includes(selectedServicio),
    );
  }, [profesionales, selectedServicio, serviciosPorProfesional]);

  useEffect(() => {
    let isMounted = true;

    if (!selectedProfesional || !selectedDate) {
      return undefined;
    }

    async function loadHorarios() {
      try {
        setIsLoadingHorarios(true);
        const horarios = await api.getHorariosDisponibles(selectedProfesional, selectedDate);

        if (isMounted) {
          setHorariosDisponibles(horarios);
        }
      } catch {
        if (isMounted) {
          setHorariosDisponibles([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingHorarios(false);
        }
      }
    }

    loadHorarios();

    return () => {
      isMounted = false;
    };
  }, [selectedDate, selectedProfesional]);

  useEffect(() => {
    let isMounted = true;

    if (!selectedProfesional) {
      return undefined;
    }

    async function loadCalendar() {
      try {
        setIsLoadingCalendar(true);
        const monthKey = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}`;
        const days = await api.getCalendarioDisponibilidad(selectedProfesional, monthKey);

        if (isMounted) {
          setCalendarAvailability(
            Object.fromEntries(days.map((day) => [day.fecha, day.disponible])),
          );
        }
      } catch {
        if (isMounted) setCalendarAvailability({});
      } finally {
        if (isMounted) setIsLoadingCalendar(false);
      }
    }

    loadCalendar();

    return () => {
      isMounted = false;
    };
  }, [calendarMonth, selectedProfesional]);

  const visibleHorarios = selectedProfesional && selectedDate ? horariosDisponibles : [];

  function updateField(name, value) {
    const nextValue = sanitizeFieldValue(name, value);

    setFormValues((currentValues) => ({
      ...currentValues,
      [name]: nextValue,
    }));

    setFormErrors((currentErrors) => ({
      ...currentErrors,
      [name]: "",
    }));
  }

  function canGoToStepTwo() {
    return Object.keys(validateClientData(formValues)).length === 0;
  }

  function canGoToStepThree() {
    return selectedServicio && selectedProfesional && acceptsProfessionalContact;
  }

  function canSubmit() {
    return canGoToStepTwo() && canGoToStepThree() && selectedDate && formValues.time;
  }

  function goNext() {
    setStatus({ type: "", message: "" });

    if (currentStep === 1) {
      const nextErrors = validateClientData(formValues);
      if (Object.keys(nextErrors).length > 0) {
        setFormErrors(nextErrors);
        setStatus({ type: "error", message: "Revisa tus datos para continuar." });
        return;
      }
    }

    if (currentStep === 1 && !canGoToStepTwo()) {
      return;
    }

    if (currentStep === 2 && !canGoToStepThree()) {
      setStatus({
        type: "error",
        message: "Selecciona servicio, profesional y acepta el contacto para continuar.",
      });
      return;
    }

    setCurrentStep((step) => Math.min(step + 1, 3));
  }

  function goBack() {
    setStatus({ type: "", message: "" });
    setCurrentStep((step) => Math.max(step - 1, 1));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validateClientData(formValues);
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      setCurrentStep(1);
      setStatus({ type: "error", message: "Revisa tus datos para continuar." });
      return;
    }

    if (!canSubmit()) {
      setStatus({ type: "error", message: "Completa todos los datos del turno." });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      const createdTurno = await api.createTurno({
        nombreCliente: normalizeName(formValues.name),
        emailCliente: normalizeEmail(formValues.email),
        telefonoCliente: normalizePhone(formValues.phone),
        idProfesional: Number(selectedProfesional),
        idServicio: Number(selectedServicio),
        fecha: selectedDate,
        hora: formValues.time,
      });

      setBookingConfirmation({
        fecha: selectedDate,
        hora: String(createdTurno.hora || formValues.time).slice(0, 5),
        profesional: createdTurno.profesional_nombre,
        servicio: createdTurno.servicio_nombre,
      });
      setFormValues(initialFormValues);
      setFormErrors({});
      setSelectedServiceSection("");
      setSelectedServicio("");
      setSelectedProfesional("");
      setAcceptsProfessionalContact(false);
      setSelectedDate("");
      setHorariosDisponibles([]);
      setCurrentStep(1);
      setStatus({ type: "", message: "" });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="section-shell" id="reservar">
      {demo && <p className="text-center">Demo local · Usá datos ficticios. No se envían correos ni se generan turnos reales.</p>}
      <div className="section-heading" data-reveal>
        <p className="text-label uppercase text-tertiary">Reservar turno</p>
        <h2>Agenda tu cita</h2>
        <p>Reserva tu turno en 3 simples pasos.</p>
      </div>

      <div className="booking-form-wrap" data-reveal data-reveal-delay="1">
        <form
          className="booking-form-card rounded-lg border border-outline-variant/30 bg-surface-bright/70 p-6 shadow-halo backdrop-blur-sm md:p-10"
          onSubmit={handleSubmit}
        >
          <LunarPhase phase={currentStep} backdrop />
          <div className="booking-steps" aria-label="Pasos de reserva">
            <StepIndicator currentStep={currentStep} number={1} title="Datos" />
            <StepIndicator currentStep={currentStep} number={2} title="Servicio" />
            <StepIndicator currentStep={currentStep} number={3} title="Turno" />
          </div>

          {currentStep === 1 ? (
            <FormGroup title="Tus datos">
              <Field
                autoComplete="name"
                error={formErrors.name}
                id="name"
                label="Nombre completo"
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Ej. Sofia Rossi"
                required
                value={formValues.name}
              />
              <div className="grid gap-6 md:grid-cols-2">
                <Field
                  autoComplete="email"
                  error={formErrors.email}
                  id="email"
                  inputMode="email"
                  label="Correo electronico"
                  onChange={(event) => updateField("email", event.target.value)}
                  placeholder="correo@gmail.com"
                  required
                  type="email"
                  value={formValues.email}
                />
                <Field
                  autoComplete="tel"
                  error={formErrors.phone}
                  id="phone"
                  inputMode="numeric"
                  label="Telefono"
                  maxLength={12}
                  onChange={(event) => updateField("phone", event.target.value)}
                  placeholder="2494412345"
                  required
                  type="tel"
                  value={formValues.phone}
                />
              </div>
            </FormGroup>
          ) : null}

          {currentStep === 2 ? (
            <>
              <div className="sector-picker">
                <ChoiceHeading number="1" title="Elegí un sector" subtitle="¿Qué tipo de servicio buscás?" />
                <div className="booking-sector-grid">
                  {availableServiceSections.map((section) => (
                    <button
                      aria-pressed={selectedServiceSection === section.value}
                      className={`booking-choice-card booking-sector-card ${selectedServiceSection === section.value ? "is-selected" : ""}`}
                      key={section.value}
                      onClick={() => {
                        setSelectedServiceSection(section.value);
                        setSelectedServicio("");
                        setSelectedProfesional("");
                        setSelectedDate("");
                        updateField("time", "");
                      }}
                      type="button"
                    >
                      <span><SectorIcon /></span>
                      <strong>{section.label}</strong>
                    </button>
                  ))}
                </div>

              </div>
              <div className="booking-choice-mobile">
                {selectedServiceSection ? (
                  <>
                    <ChoiceHeading number="2" title="Elegí un servicio" subtitle="Seleccioná la opción que preferís." />
                    <label className="booking-mobile-service-select">
                      <span className="form-label">Servicio</span>
                      <select
                        className="form-input form-input-boxed booking-service-select"
                        onChange={(event) => {
                          setSelectedServicio(event.target.value);
                          setSelectedProfesional("");
                          setSelectedDate("");
                          updateField("time", "");
                        }}
                        required
                        value={selectedServicio}
                      >
                        <option value="">Tocá para elegir un servicio</option>
                        {filteredServicios.map((service) => (
                          <option key={service.id} value={service.id}>
                            {formatServiceOption(service, profesionalesPorServicio[String(service.id)])}
                          </option>
                        ))}
                      </select>
                      {selectedServiceData ? (
                        <div className="booking-mobile-service-selected">
                          <span>{selectedServiceData.nombre}</span>
                          <strong>{formatServicePrice(selectedServiceData)}</strong>
                        </div>
                      ) : null}
                    </label>
                  </>
                ) : null}

                {selectedServicio ? (
                  <>
                    <ChoiceHeading number="3" title="Elegí una profesional" subtitle="Disponibles para este servicio." />
                    <div className="booking-professional-grid">
                      {profesionalesDisponibles.map((professional) => (
                        <button
                          aria-pressed={selectedProfesional === String(professional.id)}
                          className={`booking-choice-card booking-professional-card ${selectedProfesional === String(professional.id) ? "is-selected" : ""}`}
                          key={professional.id}
                          onClick={() => {
                            setSelectedProfesional(String(professional.id));
                            setSelectedDate("");
                            setCalendarMonth(startOfMonth(new Date()));
                            setCalendarAvailability({});
                            updateField("time", "");
                          }}
                          type="button"
                        >
                          <span>{getProfessionalInitials(professional.nombre)}</span>
                          <strong>{professional.nombre}</strong>
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}

                {selectedServiceData && selectedProfesional ? (
                  <div className="booking-choice-summary">
                    <small>Tu selección</small>
                    <strong>{selectedServiceData.nombre} · {profesionales.find((item) => String(item.id) === selectedProfesional)?.nombre}</strong>
                  </div>
                ) : null}
              </div>

              <div className="booking-choice-legacy">
              <FormGroup title="Servicio">

                <label className="booking-select-shell">
                  <span className="form-label">Servicio</span>
                  <select
                    className="form-input form-input-boxed booking-service-select"
                    disabled={!selectedServiceSection}
                    name="service-select"
                    onChange={(event) => {
                      setSelectedServicio(event.target.value);
                      setSelectedProfesional("");
                      setSelectedDate("");
                      updateField("time", "");
                    }}
                    required
                    value={selectedServicio}
                  >
                    <option value="">
                      {selectedServiceSection
                        ? "Selecciona un servicio"
                        : "Selecciona un sector primero"}
                    </option>
                    {filteredServicios.map((service) => (
                      <option key={service.id} value={service.id}>
                        {formatServiceOption(service, profesionalesPorServicio[String(service.id)])}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedServiceData ? (
                  <div className="booking-service-summary">
                    <div>
                      <span>{selectedServiceData.nombre}</span>
                      {selectedServiceProfessionals.length > 0 ? (
                        <small>
                          Asignado a {formatProfessionalList(selectedServiceProfessionals)}
                        </small>
                      ) : null}
                    </div>
                    <strong>{formatServicePrice(selectedServiceData)}</strong>
                  </div>
                ) : (
                  <p className="booking-select-help">
                    Elegi primero el sector y el servicio para ver las profesionales disponibles.
                  </p>
                )}
                <div className="hidden">
                  {filteredServicios.map((service) => (
                    <label className="cursor-pointer" key={service.id}>
                      <input
                        checked={selectedServicio === String(service.id)}
                        className="peer sr-only"
                        name="service"
                        onChange={(event) => {
                          setSelectedServicio(event.target.value);
                          setSelectedProfesional("");
                          setSelectedDate("");
                          updateField("time", "");
                        }}
                        required
                        type="radio"
                        value={service.id}
                      />
                      <span className="inline-flex rounded-full border border-outline-variant px-4 py-3 text-sm text-on-surface-variant transition peer-checked:border-secondary peer-checked:bg-secondary/10 peer-checked:text-secondary">
                        {service.nombre}
                        {formatServicePrice(service) !== "Precio a consultar"
                          ? ` · ${formatServicePrice(service)}`
                          : ""}
                      </span>
                    </label>
                  ))}
                </div>
              </FormGroup>

              <FormGroup title="Profesional">
                <label className="block">
                  <span className="form-label">Profesional</span>
                  <select
                    className="form-input form-input-boxed"
                    disabled={!selectedServicio}
                    name="professional"
                    onChange={(event) => {
                      setSelectedProfesional(event.target.value);
                      setSelectedDate("");
                      setCalendarMonth(startOfMonth(new Date()));
                      setCalendarAvailability({});
                      updateField("time", "");
                    }}
                    required
                    value={selectedProfesional}
                  >
                    <option value="">Selecciona una profesional</option>
                    {profesionalesDisponibles.map((professional) => (
                      <option key={professional.id} value={professional.id}>
                        {professional.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              </FormGroup>
              </div>

              {selectedProfesional ? (
                <label className="booking-contact-consent">
                  <input
                    checked={acceptsProfessionalContact}
                    onChange={(event) => {
                      setAcceptsProfessionalContact(event.target.checked);
                      setStatus({ type: "", message: "" });
                    }}
                    required
                    type="checkbox"
                  />
                  <span>
                    Acepto que la profesional se comunique conmigo para coordinar detalles del
                    turno.
                  </span>
                </label>
              ) : null}
            </>
          ) : null}

          {currentStep === 3 ? (
            <FormGroup title="Fecha y hora">
              <div className="booking-date-time-layout">
                <div className="booking-calendar" aria-label="Calendario de turnos">
                  <LunarPhase phase={3} backdrop calendar /><div className="booking-calendar-header">
                    <button
                      aria-label="Mes anterior"
                      disabled={!canChangeCalendarMonth(calendarMonth, -1)}
                      onClick={() => setCalendarMonth(addMonths(calendarMonth, -1))}
                      type="button"
                    >
                      ‹
                    </button>
                    <strong>{formatCalendarMonth(calendarMonth)}</strong>
                    <button
                      aria-label="Mes siguiente"
                      disabled={!canChangeCalendarMonth(calendarMonth, 1)}
                      onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
                      type="button"
                    >
                      ›
                    </button>
                  </div>
                  <div className="booking-calendar-weekdays" aria-hidden="true">
                    {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>
                  <div className="booking-calendar-grid">
                    {calendarDays.map((day) => {
                      const dateValue = toDateInputValue(day.date);
                      const selectable = isBookableDate(day.date);
                      const available = calendarAvailability[dateValue] === true;
                      const unavailable = selectable && calendarAvailability[dateValue] === false;
                      return (
                        <button
                          aria-label={`${formatBookingDate(dateValue)}${available ? ', disponible' : ', sin disponibilidad'}`}
                          className={[
                            'booking-calendar-day',
                            !day.isCurrentMonth ? 'booking-calendar-day-outside' : '',
                            available ? 'booking-calendar-day-available' : '',
                            unavailable ? 'booking-calendar-day-unavailable' : '',
                            selectedDate === dateValue ? 'booking-calendar-day-selected' : '',
                          ].filter(Boolean).join(' ')}
                          disabled={!day.isCurrentMonth || !selectable || !available || isLoadingCalendar}
                          key={dateValue}
                          onClick={() => {
                            setSelectedDate(dateValue);
                            updateField('time', '');
                          }}
                          type="button"
                        >
                          {day.date.getDate()}
                        </button>
                      );
                    })}
                  </div>
                  <div className="booking-calendar-legend">
                    <span><i className="is-available" /> Disponible</span>
                    <span><i className="is-unavailable" /> Sin horarios</span>
                  </div>
                </div>
                <section className="booking-time-panel" aria-labelledby="hour-heading">
                  <div className="booking-time-heading">
                    <span className="text-label uppercase text-tertiary" id="hour-heading">Horarios disponibles</span>
                    <strong aria-live="polite">
                      {selectedDate ? formatBookingDate(selectedDate) : "Elegí un día en el calendario"}
                    </strong>
                  </div>
                  {selectedDate && (isLoadingHorarios || !visibleHorarios.length ? (
                    <p role="status">{isLoadingHorarios ? "Buscando horarios…" : "No quedan horarios. Probá con otro día."}</p>
                  ) : (
                    <div className="moon-hours" role="group" aria-label="Elegí un horario">
                      {visibleHorarios.map(time => (
                        <button type="button" key={time} aria-pressed={formValues.time === time}
                          onClick={() => updateField("time", time)}>{time.slice(0, 5)}</button>
                      ))}
                    </div>
                  ))}
                </section>
              </div>
            </FormGroup>
          ) : null}

          {status.message ? <p className="form-error">{status.message}</p> : null}

          {currentStep === 3 && (
            <details className="moon-summary">
              <summary><span className="font-display">Tu cita en Moon</span><span className="review-label">Ver resumen</span><span className="hide-label">Ocultar resumen</span></summary>
              <dl>
                <div><dt>Servicio</dt><dd>{selectedServiceData?.nombre}</dd></div>
                <div><dt>Profesional</dt><dd>{profesionales.find(p => String(p.id) === selectedProfesional)?.nombre}</dd></div>
                <div><dt>Fecha y hora</dt><dd aria-live="polite">
                  {selectedDate ? formatBookingDate(selectedDate) : "Elegí un día"}
                  {selectedDate && (formValues.time ? ` · ${formValues.time} hs` : " · Elegí un horario")}
                </dd></div>
              </dl>
            </details>
          )}
          <div className="booking-actions">
            {currentStep > 1 ? (
              <LunarAction icon="back" className="lunar-light lunar-back" onClick={goBack} type="button">
                Volver
              </LunarAction>
            ) : null}
            {currentStep < 3 ? (
              <LunarAction icon="spark" className="lunar-next" onClick={goNext} type="button">
                Siguiente
              </LunarAction>
            ) : (
              <LunarAction
                icon="calendar" className="lunar-next"
                disabled={isSubmitting || !canSubmit()}
                type="submit"
              >
                {isSubmitting ? "Enviando..." : "Reservar ahora"}
              </LunarAction>
            )}
          </div>
        </form>
      </div>

      <aside className="policies-contact home-studio-contact" data-reveal>
        <p className="text-label uppercase text-tertiary">¿Tenés alguna duda?</p>
        <h2>Estamos para ayudarte</h2>
        <p>Podés comunicarte con el estudio antes de reservar o modificar un turno existente.</p>
        <LunarAction icon="camera" href="https://www.instagram.com/moonstudio.ok/" rel="noreferrer" target="_blank">
          Contactar al estudio
        </LunarAction>
      </aside>

      {bookingConfirmation ? (
        <div
          aria-labelledby="booking-confirmation-title"
          aria-modal="true"
          className="profile-modal-backdrop booking-confirmation-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBookingConfirmation(null);
          }}
          role="dialog"
        >
          <div className="booking-confirmation-modal">
            <p className="text-label uppercase text-tertiary">Reserva confirmada</p>
            <h2 id="booking-confirmation-title">{demo ? "Reserva simulada" : "Turno agendado con éxito"}</h2>
            <div className="booking-confirmation-details">
              <div>
                <span>Profesional</span>
                <strong>{bookingConfirmation.profesional}</strong>
              </div>
              <div>
                <span>Servicio</span>
                <strong>{bookingConfirmation.servicio}</strong>
              </div>
              <div>
                <span>Fecha</span>
                <strong>{formatBookingDate(bookingConfirmation.fecha)}</strong>
              </div>
              <div>
                <span>Horario</span>
                <strong>{bookingConfirmation.hora} hs</strong>
              </div>
            </div>
            <p className="booking-confirmation-note">
              {demo ? "Esta prueba no genera un turno real." : "Tu turno ya quedó registrado. De requerir una atención especial o personalizada, podrás compartir los detalles con la profesional cuando se comunique."}
            </p>
            <LunarAction
              autoFocus
              icon="check" className="lunar-confirm"
              onClick={() => setBookingConfirmation(null)}
              type="button"
            >
              OK
            </LunarAction>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function LunarPhase({ phase, backdrop = false, calendar = false }) {
  const id = calendar ? "calendar-moon" : backdrop ? "moon-watermark" : `moon-step-${phase}`;
  return (
    <svg className={backdrop ? "moon-watermark" : "phase-art"} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="72%" cy="28%" r="80%">
          <stop stopColor="#fffbe7" />
          <stop offset=".52" stopColor="#efd09a" />
          <stop offset="1" stopColor="#a56b37" />
        </radialGradient>
        <clipPath id={`${id}-edge`}><circle cx="50" cy="50" r="34" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-edge)`}>
        <circle cx="50" cy="50" r="34" fill={`url(#${id})`} />
        <g fill="#89572e" opacity=".15">
          <circle cx="62" cy="35" r="6" /><circle cx="45" cy="59" r="10" />
          <circle cx="70" cy="58" r="4" /><circle cx="34" cy="28" r="5" />
        </g>
        <ellipse className="phase-shadow" cx="50" cy="50" rx="34" ry="36" fill="#493932"
          style={{ transform: ["translateX(-15px)", "translateX(-34px) scaleY(3)", "translateX(-70px)"][phase - 1] }} />
      </g>
      <circle cx="50" cy="50" r="34" stroke="#c99c60" fill="none" />
      <g className="phase-orbit">
        <ellipse cx="50" cy="50" rx="47" ry="38" transform="rotate(-38 50 50)" stroke="#c39b65" fill="none" />
        <path d="M81 9Q82 18 90 19Q82 20 81 29Q80 20 72 19Q80 18 81 9" fill="#e6b876" />
      </g>
    </svg>
  );
}

function StepIndicator({ currentStep, number, title }) {
  const isActive = currentStep === number;
  const isDone = currentStep > number;

  return (
    <div
      aria-current={isActive ? "step" : undefined}
      className={`booking-step ${isActive ? "booking-step-active" : ""} ${
        isDone ? "booking-step-done" : ""
      }`}
    >
      <span className="phase-disc" aria-hidden="true">
        <LunarPhase phase={number} />
      </span>
      <strong>{title}</strong>
    </div>
  );
}

function FormGroup({ children, title }) {
  return (
    <fieldset key={title} className="moon-fields mb-10 space-y-6">
      <legend className="w-full border-b border-outline-variant/40 pb-3 font-display text-3xl text-secondary">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  autoComplete,
  error,
  id,
  inputMode,
  label,
  maxLength,
  onChange,
  placeholder,
  required,
  type = "text",
  value,
  variant,
}) {
  return (
    <label className="block">
      <span className="form-label">{label}</span>
      <input
        aria-invalid={error ? "true" : "false"}
        autoComplete={autoComplete}
        className={`form-input ${variant === "boxed" ? "form-input-boxed" : ""}`}
        id={id}
        inputMode={inputMode}
        maxLength={maxLength}
        name={id}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        type={type}
        value={value}
      />
      {error ? <span className="field-error">{error}</span> : null}
    </label>
  );
}

function sanitizeFieldValue(name, value) {
  if (name === "name") return value.replace(/[^A-Za-zÀ-ÿÑñ\s]/g, "").slice(0, 80);
  if (name === "phone") return normalizePhone(value);
  if (name === "email") return value.trim().toLowerCase().slice(0, 120);
  return value;
}

function normalizeName(value) {
  return value.trim().replace(/\s+/g, " ");
}

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

function normalizePhone(value) {
  return value.replace(/\D/g, "").slice(0, 12);
}

function validateClientData(values) {
  const errors = {};
  const name = normalizeName(values.name);
  const email = normalizeEmail(values.email);
  const phone = normalizePhone(values.phone);
  const emailDomain = email.split("@")[1];

  if (!NAME_REGEX.test(name)) {
    errors.name = "Ingresa nombre y apellido, solo letras y espacios.";
  }

  if (!EMAIL_REGEX.test(email) || !ALLOWED_EMAIL_DOMAINS.has(emailDomain)) {
    errors.email = "Usa un correo valido, por ejemplo Gmail, Hotmail u Outlook.";
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.phone = "Ingresa solo numeros, entre 7 y 12 digitos.";
  }

  return errors;
}

function formatServiceOption(service, professionalNames = []) {
  const price = formatServicePrice(service);
  const serviceLabel =
    price === "Precio a consultar" ? service.nombre : `${service.nombre} - ${price}`;
  const professionalsLabel = professionalNames.length
    ? ` - ${formatProfessionalList(professionalNames)}`
    : "";

  return `${serviceLabel}${professionalsLabel}`;
}

function ChoiceHeading({ number, title, subtitle }) {
  return (
    <div className="booking-choice-heading">
      <span>{number}</span>
      <div>
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

function formatProfessionalList(professionalNames = []) {
  if (professionalNames.length <= 2) return professionalNames.join(" y ");
  return `${professionalNames.slice(0, -1).join(", ")} y ${professionalNames.at(-1)}`;
}



function getProfessionalInitials(name) {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatServicePrice(service) {
  const priceType = service.precio_tipo || "consultar";
  const min = formatCurrency(service.precio_min ?? service.precio);
  const max = formatCurrency(service.precio_max);

  if (priceType === "fijo" && min) return min;
  if (priceType === "desde" && min) return `Desde ${min}`;
  if (priceType === "rango" && min && max) return `${min} a ${max}`;
  return "Precio a consultar";
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return "";
  return `$${Number(value).toLocaleString("es-AR")}`;
}

function formatBookingDate(value) {
  const [year, month, day] = String(value).split("-");
  const date = new Date(Number(year), Number(month) - 1, Number(day), 12);

  return new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 12);
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
}

function buildCalendarDays(month) {
  const firstDay = startOfMonth(month);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(firstDay);
  gridStart.setDate(firstDay.getDate() - mondayOffset);

  return Array.from({ length: 42 }, (_item, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return { date, isCurrentMonth: date.getMonth() === month.getMonth() };
  });
}

function isBookableDate(date) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const lastDate = new Date(today);
  lastDate.setDate(today.getDate() + BOOKING_WINDOW_DAYS - 1);
  return date >= today && date <= lastDate;
}

function canChangeCalendarMonth(month, direction) {
  const target = addMonths(month, direction);
  const todayMonth = startOfMonth(new Date());
  const lastDate = new Date();
  lastDate.setDate(lastDate.getDate() + BOOKING_WINDOW_DAYS - 1);
  const lastMonth = startOfMonth(lastDate);
  return target >= todayMonth && target <= lastMonth;
}

function formatCalendarMonth(date) {
  return new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(date);
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}





function SectorIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor"
      strokeWidth="1.55" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 4A12 12 0 1 0 28 21A11 11 0 0 1 18 4Z" />
    </svg>
  );
}
