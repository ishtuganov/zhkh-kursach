const VALIDATION_RULES = {
    address: {
        required: 'Адрес обязателен',
        minLength: { value: 5, message: 'Адрес должен содержать минимум 5 символов' },
        maxLength: { value: 200, message: 'Адрес не должен превышать 200 символов' },
        pattern: {
            value: /^[а-яА-ЯёЁa-zA-Z0-9\s.,\-/]+$/,
            message: 'Адрес содержит недопустимые символы'
        },
    },
    ownerName: {
        required: 'Имя владельца обязательно',
        minLength: { value: 2, message: 'Имя должно содержать минимум 2 символа' },
        maxLength: { value: 100, message: 'Имя не должно превышать 100 символов' },
        pattern: {
            value: /^[а-яА-ЯёЁa-zA-Z\s.\-]+$/,
            message: 'Имя содержит недопустимые символы (только буквы, пробелы, точки и дефисы)'
        },
    },
    area: {
        required: 'Площадь обязательна',
        min: { value: 1, message: 'Площадь должна быть больше 0' },
        max: { value: 10000, message: 'Площадь не может превышать 10 000 м²' },
    },
    residents: {
        required: 'Количество жильцов обязательно',
        min: { value: 1, message: 'Минимум 1 жилец' },
        max: { value: 50, message: 'Не более 50 жильцов' },
    },
    email: {
        maxLength: { value: 100, message: 'Email не должен превышать 100 символов' },
        pattern: {
            value: /^$|^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,
            message: 'Неверный формат email (пример: name@mail.ru)'
        },
    },
    serviceName: {
        required: 'Наименование услуги обязательно',
        minLength: { value: 2, message: 'Минимум 2 символа' },
        maxLength: { value: 150, message: 'Не более 150 символов' },
    },
    serviceCode: {
        required: 'Код услуги обязателен',
        minLength: { value: 1, message: 'Минимум 1 символ' },
        maxLength: { value: 20, message: 'Не более 20 символов' },
    },
    serviceUnit: {
        required: 'Единица измерения обязательна',
        maxLength: { value: 20, message: 'Не более 20 символов' },
    },
    servicePrice: {
        required: 'Тариф обязателен',
        min: { value: 0.01, message: 'Тариф должен быть больше 0' },
        max: { value: 999999.99, message: 'Тариф не может превышать 999 999.99' },
    },
    recalcAmount: {
        required: 'Сумма перерасчета обязательна',
        notZero: { value: true, message: 'Сумма не может быть нулевой' },
        min: { value: -30000, message: 'Минимум -30 000 руб' },
        max: { value: 30000, message: 'Максимум 30 000 руб' },
    },
    recalcDates: {
        dateOrder: 'Дата начала не может быть позже даты окончания',
    },
};

export function validateField(fieldName, value, extraRules = {}) {
    const rules = { ...VALIDATION_RULES[fieldName], ...extraRules };
    if (!rules) return null;

    const strValue = String(value || '').trim();

    // Обязательность
    if (rules.required && !strValue) {
        return rules.required;
    }

    if (!strValue && !rules.required) return null;

    // Мин. длина
    if (rules.minLength && strValue.length < rules.minLength.value) {
        return rules.minLength.message;
    }

    // Макс. длина
    if (rules.maxLength && strValue.length > rules.maxLength.value) {
        return rules.maxLength.message;
    }

    // Паттерн
    if (rules.pattern && !rules.pattern.value.test(strValue)) {
        return rules.pattern.message;
    }

    // Числовые проверки
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
        if (rules.min !== undefined && numValue < rules.min.value) {
            return rules.min.message;
        }
        if (rules.max !== undefined && numValue > rules.max.value) {
            return rules.max.message;
        }
        if (rules.notZero && numValue === 0) {
            return rules.notZero.message;
        }
    }

    return null;
}

export function validateForm(fields) {
    const errors = {};
    for (const [name, { value, rules }] of Object.entries(fields)) {
        const error = validateField(name, value, rules || {});
        if (error) errors[name] = error;
    }
    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
}