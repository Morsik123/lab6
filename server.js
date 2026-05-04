'use strict';

require('dotenv').config(); 
const Hapi = require('@hapi/hapi');
const Path = require('path');
const Inert = require('@hapi/inert');
const nodemailer = require('nodemailer'); 

const init = async () => {
    const server = Hapi.server({
        port: 3000,
        host: 'localhost'
    });

    await server.register(Inert);

    // Налаштування транспорту для Mailtrap Sandbox
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || 2525), // Перетворюємо порт у число
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });

    // Логер для відстеження запитів у терміналі
    server.events.on('response', (request) => {
        console.log(`Запит: ${request.path} -> Статус: ${request.response.statusCode}`);
    });

    // РОУТ ДЛЯ ОБРОБКИ ФОРМИ
    server.route({
        method: 'POST',
        path: '/api/contact',
        handler: async (request, h) => {
            const { name, email, subject, message } = request.payload;

            // Валідація даних
            if (!name || !email || !subject || !message) {
                return h.response({ error: "Всі поля обов'язкові!" }).code(400);
            }

            try {
                
                await transporter.sendMail({
                    from: `"Сайт-портфоліо" <mailtrap@example.com>`, 
                    to: process.env.RECEIVER_EMAIL, 
                    subject: `Нове повідомлення: ${subject}`,
                    text: `Від: ${name} (${email})\n\nПовідомлення:\n${message}`,
                });

                console.log(`Лист від ${name} доставлено в Mailtrap!`);
                return h.response({ message: "Успішно надіслано!" }).code(200);
            } catch (error) {
                console.error("Помилка SMTP:", error);
                return h.response({ error: "Помилка відправки." }).code(500);
            }
        }
    });

    server.route({
        method: 'GET',
        path: '/{param*}',
        handler: {
            directory: {
                path: Path.join(__dirname, 'public'),
                listing: false,
                index: ['index.html'],
                redirectToSlash: true
            }
        }
    });

    await server.start();
    console.log('Сервер працює: %s', server.info.uri);
};

init();