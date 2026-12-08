FROM php:8.3-apache
RUN docker-php-ext-install pdo pdo_mysql && a2enmod rewrite
COPY . /var/www/html/
COPY php.ini /usr/local/etc/php/conf.d/zz-store.ini
EXPOSE 80
