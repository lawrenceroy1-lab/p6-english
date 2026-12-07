"""Extra pictures on Learn cards (made with mflux on T. Roy's Mac).
PICS[unit][section] = [(card index, file name, picture prompt)].
Files live in img/learn/. A card gets its picture only if the file exists."""
import os

STYLE = ("cute colorful flat vector illustration for a children's English textbook, "
         "clean simple shapes, soft shading, plain white background, "
         "no text, no letters, no words, no numbers")

PICS = {
    "05": {
        "opener":   [(0, "u5-welcome", "children doing extreme sports: a boy on a skateboard jumping, a girl kitesurfing on blue waves, a mountain biker")],
        "grammar1": [(0, "u5-kitesurf", "a happy girl kitesurfing on the sea with a big colorful kite")],
        "vocab2":   [(0, "u5-safety", "a boy wearing a bike helmet, elbow pads and knee pads, standing next to his bike, smiling")],
        "grammar2": [(0, "u5-skate-trick", "a boy doing a cool skateboard trick in a skate park while two friends cheer with amazed faces")],
        "mission":  [(0, "u5-nature", "three children exploring a green forest, looking at a butterfly and a tall tree")],
    },
    "06": {
        "opener":   [(0, "u6-welcome", "two young explorers with flashlights discovering an ancient stone temple with old statues")],
        "grammar1": [(0, "u6-thief", "a cartoon thief in a black mask tiptoeing away from a museum at night carrying a bag of gold coins, funny not scary")],
        "grammar2": [(0, "u6-hiker", "a hiker in the snowy mountains finding something frozen in the ice, surprised face, friendly cartoon")],
        "reading":  [(1, "u6-atlantis", "an ancient sunken city with white columns and temples under the blue sea, fish swimming around")],
        "mission":  [(0, "u6-museum", "children in a local history museum looking at old pots, old coins and an old map in glass cases")],
        "writing":  [(3, "u6-terracotta", "rows of ancient Chinese terra-cotta warrior statues standing in a big pit")],
    },
    "07": {
        "opener":   [(0, "u7-welcome", "a table of chocolate treats: chocolate bars, chocolate cake, cupcakes and a cup of hot chocolate")],
        "vocab1":   [(0, "u7-cacao-tree", "a cacao tree in a rainforest with big yellow and orange cacao pods growing on the trunk")],
        "grammar1": [(0, "u7-ancient-drink", "ancient Maya people in traditional clothes pouring a chocolate drink from one cup to another")],
        "grammar2": [(0, "u7-recipe-cook", "a boy in a kitchen reading a printed recipe paper while stirring a pot")],
        "vocab2":   [(0, "u7-baking", "two children baking a chocolate cake together in a kitchen, measuring cups, eggs and a mixing bowl")],
        "reading":  [(1, "u7-beans", "cacao beans drying in the sun and a farmer holding an open cacao pod")],
        "mission":  [(0, "u7-market", "children at a farmers market choosing fresh fruit and vegetables")],
        "writing":  [(1, "u7-gift", "a family sharing a box of chocolates as a gift at a celebration")],
    },
    "08": {
        "opener":   [(0, "u8-welcome", "a happy family on a cool vacation with a suitcase, a camera and sunglasses, mountains and sea behind them")],
        "vocab1":   [(0, "u8-choose", "a girl thinking about vacations, with a beach, a tent in the mountains and a theme park in thought bubbles")],
        "grammar1": [(0, "u8-daydream", "a boy at his school desk daydreaming of swimming at a tropical beach, shown in a big thought bubble")],
        "grammar2": [(0, "u8-rather", "split picture: on the left a jungle ecotour with a guide and birds, on the right a theme park with a roller coaster")],
        "vocab2":   [(0, "u8-packing", "a girl packing a suitcase on her bed with clothes, sunglasses, a passport and a camera")],
        "reading":  [(1, "u8-treehouse-india", "a wooden tree house hotel high in a tall tree in a green Indian forest"),
                     (2, "u8-treehouse-peru", "a round tree house in the Amazon rainforest of Peru with a monkey and a parrot nearby")],
        "mission":  [(0, "u8-respect", "polite tourists quietly visiting an old temple, taking photos respectfully and putting trash in a bin")],
    },
    "review": {
        "review":   [(0, "rv-review", "four small scenes together: a skateboarder, an ancient mummy coffin, a chocolate bar and a beach with a suitcase")],
        "talk1":    [(2, "rv-talk1", "three boys sitting at a table with a board game, one boy is talking excitedly to the others")],
        "talk2":    [(2, "rv-talk2", "a puzzled girl and a puzzled boy scratching their heads with big question marks floating above them, empty hands")],
    },
}


def apply(unit, root):
    """Put img on Learn cards whose picture file exists."""
    for sec in unit.get("sections", []):
        for idx, name, _ in PICS.get(str(unit.get("unit")), {}).get(sec.get("id"), []):
            rel = f"img/learn/{name}.jpg"
            cards = sec.get("learn", [])
            if idx < len(cards) and os.path.exists(os.path.join(root, rel)):
                cards[idx]["img"] = rel


if __name__ == "__main__":
    for u, secs in PICS.items():
        for s, items in secs.items():
            for idx, name, prompt in items:
                print(f"{name}\t{prompt}, {STYLE}")
