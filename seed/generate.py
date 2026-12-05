"""Генератор сида «Лавки»: seed/categories.csv и seed/products.csv.

Детерминированный (random.seed), запуск: python3 seed/generate.py.
Файлы уже лежат в репозитории, перегенерировать не нужно.
"""
import csv
import os
import random

random.seed(42)
HERE = os.path.dirname(os.path.abspath(__file__))

CATEGORIES = [
    (1, "Электроника", "electronics", ["Наушники", "Колонка", "Пауэрбанк", "Мышь", "Клавиатура", "Зарядка", "Веб-камера", "Смарт-часы"], (990, 19990)),
    (2, "Дом", "home", ["Чайник", "Лампа", "Плед", "Кружка", "Подушка", "Органайзер", "Свеча", "Полотенце"], (290, 6990)),
    (3, "Одежда", "clothes", ["Худи", "Футболка", "Шапка", "Носки", "Свитшот", "Куртка", "Шарф", "Кепка"], (390, 12990)),
    (4, "Спорт", "sport", ["Коврик", "Бутылка", "Эспандер", "Скакалка", "Гантели", "Рюкзак", "Мяч", "Фитнес-резинка"], (290, 8990)),
    (5, "Книги", "books", ["Роман", "Сборник рассказов", "Учебник Go", "Блокнот", "Комикс", "Справочник", "Ежедневник", "Атлас"], (290, 2990)),
    (6, "Красота", "beauty", ["Крем", "Шампунь", "Маска", "Бальзам", "Сыворотка", "Скраб", "Гель", "Тоник"], (190, 3990)),
    (7, "Игрушки", "toys", ["Конструктор", "Пазл", "Настольная игра", "Мягкая игрушка", "Машинка", "Кубик", "Набор для рисования", "Головоломка"], (290, 7990)),
    (8, "Продукты", "food", ["Кофе", "Чай", "Шоколад", "Мёд", "Орехи", "Паста", "Гранола", "Оливковое масло"], (190, 1990)),
]
MODELS = ["Tone", "Base", "Flow", "Nord", "Loft", "Mira", "Pulse", "Terra", "Lumo", "Orbit", "Kite", "Fjord", "Sola", "Vela", "Rio", "Atom"]
TRAITS = ["лёгкий", "на каждый день", "в подарок", "с запасом прочности", "из новой коллекции", "компактный", "для дома и поездок", "бестселлер недели"]

with open(os.path.join(HERE, "categories.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "title"])
    for cid, title, *_ in CATEGORIES:
        w.writerow([cid, title])

with open(os.path.join(HERE, "products.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "category_id", "title", "description", "price", "stock", "image"])
    for pid in range(1, 1001):
        cid, ctitle, slug, nouns, (lo, hi) = CATEGORIES[(pid * 7 + pid // 13) % len(CATEGORIES)]
        noun = random.choice(nouns)
        title = f"{noun} {random.choice(MODELS)} {random.randint(1, 9)}"
        desc = f"{noun} из категории «{ctitle}», {random.choice(TRAITS)}. Артикул LV-{pid:04d}."
        rub = random.randint(lo // 10, hi // 10) * 10 - 10 + 9  # 1 489, 2 999 и т.п.
        rub = max(rub, lo)
        r = random.random()
        stock = 0 if r < 0.05 else random.randint(1, 3) if r < 0.2 else random.randint(4, 60)
        w.writerow([pid, cid, title, desc, rub * 100, stock, f"/img/{slug}.svg"])
print("ok")
