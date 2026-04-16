export function generateRandomUsername(): string {
    const adjectives = [
        'Mysterious', 'Silent', 'Cunning', 'Swift', 'Shadowy',
        'Cold', 'Grim', 'Sly', 'Dark', 'Stealthy',
        'Lone', 'Hidden', 'Fierce', 'Vigilant', 'Ghostly'
    ];
    const characters = [
        'Wolf', 'Falcon', 'Specter', 'Viper', 'Ghost',
        'Agent', 'Stalker', 'Raven', 'Shadow', 'Hunter',
        'Rogue', 'Enid', 'Sinclair', 'Blade', 'Phantom'
    ];

    const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const character = characters[Math.floor(Math.random() * characters.length)];
    const number = Math.floor(Math.random() * 900) + 100;

    return `${adjective}${character}_${number}`;
}
